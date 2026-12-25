// Le chef d'orchestre : il relie le serveur, la 3D, les sons et l'interface.
import { envoyer, lireEtat } from './api.js';
import { roue } from './icones.js';
import { EcranJeu } from './jeu.js';
import { $, creer, MODES, pluriel } from './outils.js';
import * as panneaux from './panneaux.js';
import { garderReglages, lireReglages } from './reglages.js';
import { Manoir } from './scene/manoir.js';
import { Son } from './son.js';

let reglages = lireReglages();
let etat = null;
let vue = 'menu';
let occupe = false; // une réponse ou une animation est en cours
let dernierChoix = null;

const son = new Son(reglages.volume, reglages.ambiance);
const manoir = creerManoir();
const ecran = new EcranJeu({
  lettre: (l) => jouer('lettre', { lettre: l }),
  mot: (m) => jouer('mot', { mot: m }),
  indice: () => jouer('indice'),
  objet: (nom) => jouer('objet', { nom }),
  souffle: () => souffler(),
});

// Sans carte 3D, le jeu marche quand même, avec un simple fond
function creerManoir() {
  try {
    const m = new Manoir($('#scene'), reglages);
    m.quandEclair = () => son.tonnerre();
    return m;
  } catch (e) {
    console.warn('3D impossible :', e.message);
    document.body.classList.add('sans-3d');
    const rien = () => {};
    return { cadrer: rien, commencer: rien, poserBougies: rien, reussir: rien, gagner: rien, perdre: () => 300, regler: rien, passerPorte: async () => {} };
  }
}

const attendre = (ms) => new Promise((f) => setTimeout(f, ms));

function changerVue(nom) {
  document.body.classList.remove('attaque', 'finie');
  vue = nom;
  document.body.dataset.vue = nom;
  $('#menu').inert = nom !== 'menu';
  $('#jeu').inert = nom !== 'jeu';
  manoir.cadrer(nom);
}

// ----- Le menu -----

function dessinerMenu() {
  const p = etat.partie;
  const enCours = p && (p.statut === 'en cours' || p.statut === 'choix');
  const fait = etat.jour_fait;
  const entree = (titre, texte, action, plus = {}) => creer('li', {}, creer('button', { type: 'button', onclick: action, ...plus }, creer('strong', { texte: titre }), creer('small', { texte })));
  $('#choix').replaceChildren(...[
    enCours && entree('Reprendre', `${MODES[p.mode]}${p.mode === 'ascension' ? `, pièce ${p.piece}` : ''}, ${pluriel(p.bougies, 'bougie')}`, reprendre, { classe: 'reprendre' }),
    entree("L'ascension", 'Sept pièces, des objets, une seule vie', () => panneaux.choisirAscension(commencer)),
    entree('Une nuit', 'Un mot, six bougies', () => panneaux.choisirNuit(etat.categories, commencer)),
    entree('Le mot du jour', fait ? 'Déjà joué, reviens demain' : 'Une seule chance par jour', () => commencer({ mode: 'jour' }), { disabled: fait }),
    entree('Duel', 'Ton ami écrit le mot, tu le trouves', () => panneaux.preparerDuel(commencer)),
    entree('Comment jouer', 'Les règles en une minute', () => panneaux.montrerAide()),
    entree('Le carnet', 'Scores, chiffres et trophées', () => panneaux.montrerCarnet(etat, () => demanderNom(false))),
  ].filter(Boolean));
  $('#bonsoir').textContent = etat.pseudo ? `Bonsoir ${etat.pseudo}.` : '';
}

async function allerMenu() {
  panneaux.fermerPanneau();
  ecran.arreter();
  try {
    etat = await envoyer('fermer');
  } catch (e) {
    return alerter(e.message);
  }
  manoir.commencer(6);
  son.danger = 0;
  document.title = 'Le Manoir';
  dessinerMenu();
  changerVue('menu');
}

function demanderNom(obligatoire) {
  panneaux.demanderNom(etat.pseudo, async (nom) => {
    etat = await envoyer('pseudo', { nom });
    panneaux.fermerPanneau();
    dessinerMenu();
  }, obligatoire);
}

// ----- La partie -----

async function commencer(choix, sur = false) {
  const p = etat.partie;
  if (!sur && p && (p.statut === 'en cours' || p.statut === 'choix')) {
    // on demande avant d'écraser une partie
    panneaux.confirmerRemplacement(() => commencer(choix, true).catch((e) => alerter(e.message)));
    return;
  }
  dernierChoix = choix;
  etat = await envoyer('partie', choix);
  panneaux.fermerPanneau();
  son.note = 0;
  son.porte();
  entrer(etat.evenement);
}

function reprendre() {
  son.porte();
  entrer();
  if (etat.partie.statut === 'choix') panneaux.choisirObjet(etat.partie, prendreObjet);
}

async function entrer(evenement) {
  occupe = true;
  await manoir.passerPorte();
  manoir.commencer(etat.partie.bougies, etat.partie.piece);
  changerVue('jeu');
  // le temps passé dans la porte ne compte pas : on relance le compte à rebours
  etat = { ...(await lireEtat()), evenement };
  ecran.dessiner(etat.partie, evenement);
  majDanger();
  occupe = false;
}

const majDanger = () => { son.danger = 1 - etat.partie.bougies / 6; };

const enAttente = []; // les lettres tapées trop vite : on les joue juste après

async function jouer(adresse, donnees) {
  if (vue !== 'jeu') return;
  if (occupe) {
    if (adresse === 'lettre' && enAttente.length < 4) enAttente.push(donnees);
    return;
  }
  occupe = true;
  son.reveiller();
  try {
    etat = await envoyer(adresse, donnees);
    await reagir(etat.evenement);
  } catch (e) {
    ecran.dire(e.message, true);
  }
  occupe = false;
  const suivante = enAttente.shift();
  if (suivante && etat.partie.statut === 'en cours') jouer('lettre', suivante);
  else enAttente.length = 0;
}

// le vent peut arriver pendant une autre action : on réessaie juste après
async function souffler() {
  if (vue !== 'jeu' || panneaux.panneauOuvert()) return;
  if (occupe) return void setTimeout(souffler, 200);
  await jouer('souffle');
}

async function reagir(e) {
  const v = etat.partie;
  ecran.dessiner(v, e);
  majDanger();
  if (e.eteintes > 0) son.rate();
  else if (e.type === 'protege') son.protege();
  else if (e.type === 'journal') son.papier();
  else if (e.type === 'juste') son.juste(e.nombre || 1);
  else son.objet();
  if (e.type === 'indice') son.papier();
  if (e.type === 'juste' || e.type === 'miroir') manoir.reussir();
  if (e.fin !== 'defaite') manoir.poserBougies(v.bougies);

  if (e.fin === 'defaite') await perdre();
  else if (e.fin === 'victoire') await gagner();
  else if (e.fin === 'piece') {
    await attendre(1100);
    panneaux.choisirObjet(v, prendreObjet);
  }
}

async function prendreObjet(nom) {
  try {
    etat = await envoyer('choix', { nom });
  } catch (e) {
    return alerter(e.message);
  }
  panneaux.fermerPanneau();
  son.note = 0;
  son.porte();
  await entrer(etat.evenement);
}

async function gagner() {
  son.danger = 0;
  manoir.gagner();
  son.victoire();
  document.body.classList.add('finie');
  await attendre(2600);
  montrerFin();
}

async function perdre() {
  son.danger = 0;
  document.body.classList.add('attaque');
  const duree = manoir.perdre();
  son.defaite(reglages.calme);
  await attendre(duree);
  montrerFin();
}

function montrerFin() {
  // on laisse la place au décor : le jour qui se lève, ou elle
  document.body.classList.add('finie');
  manoir.cadrer('menu');
  panneaux.montrerFin(etat, {
    rejouer: () => {
      if (etat.partie.mode === 'duel') return panneaux.preparerDuel(commencer);
      const p = etat.partie;
      commencer(dernierChoix || { mode: p.mode, difficulte: p.difficulte }, true).catch((e) => alerter(e.message));
    },
    menu: allerMenu,
  });
}

// ----- Pause, réglages et clavier -----

function changerReglages(nouveaux) {
  reglages = { ...reglages, ...nouveaux };
  garderReglages(reglages);
  son.regler(reglages.volume, reglages.ambiance);
  if ('calme' in nouveaux || 'qualite' in nouveaux) manoir.regler(reglages);
}

function pause() {
  if (occupe) return;
  ecran.arreter();
  const reprendreJeu = async () => {
    // on redemande l'état : le serveur redonne du temps
    if (vue !== 'jeu') return;
    etat = await lireEtat();
    ecran.dessiner(etat.partie);
  };
  panneaux.menuPause({
    reprendre: reprendreJeu,
    quitter: allerMenu,
    reglages: () => panneaux.montrerReglages(reglages, changerReglages, reprendreJeu),
    aide: () => panneaux.montrerAide(reprendreJeu),
    abandonner: () => {
      panneaux.fermerPanneau();
      jouer('abandon');
    },
  });
}

function alerter(texte) {
  const a = $('#alerte');
  a.textContent = texte;
  a.hidden = false;
  clearTimeout(alerter.fin);
  alerter.fin = setTimeout(() => { a.hidden = true; }, 5000);
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || panneaux.panneauOuvert() || vue !== 'jeu') return;
  if (e.key === 'Escape') {
    e.preventDefault();
    if (document.activeElement === $('#mot-entier')) return document.activeElement.blur();
    return pause();
  }
  if (e.target.matches('input')) return;
  // Entrée pour écrire le mot, 1 à 4 pour les objets
  if (e.key === 'Enter' && document.activeElement === document.body) {
    e.preventDefault();
    return $('#mot-entier').focus();
  }
  const objet = etat.partie.objets[Number(/^Digit([1-4])$/.exec(e.code)?.[1]) - 1];
  if (objet && !e.repeat) return void jouer('objet', { nom: objet });
  const lettre = e.key.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/^[a-z]$/i.test(lettre) && !e.repeat) jouer('lettre', { lettre });
});

addEventListener('pointerdown', () => son.reveiller());
addEventListener('keydown', () => son.reveiller());
$('#pause').addEventListener('click', pause);
$('#ouvrir-reglages').innerHTML = roue;
$('#ouvrir-reglages').addEventListener('click', () => panneaux.montrerReglages(reglages, changerReglages));

// ----- Le démarrage -----

try {
  etat = await lireEtat();
  dessinerMenu();
  changerVue('menu');
  document.body.classList.add('pret');
  // une partie finie mais pas fermée : on la range
  if (etat.partie && ['victoire', 'defaite'].includes(etat.partie.statut)) await allerMenu();
  if (!etat.pseudo) demanderNom(true);
} catch (e) {
  alerter(e.message);
}
