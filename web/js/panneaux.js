// Les fenêtres : choix d'une partie, duel, carnet, réglages, objets et fin de partie.
import { coupe, croix, OBJETS } from './icones.js';
import { $, creer, MODES, NIVEAUX, nombre } from './outils.js';

const boite = $('#panneau');
let surFermer = null;

function ouvrir(titre, contenu, { fermable = true, classe = '', fermer } = {}) {
  boite.className = classe;
  surFermer = fermer || null;
  boite.dataset.fermable = fermable ? 'oui' : 'non';
  boite.replaceChildren(
    creer('header', {}, creer('h2', { id: 'titre-panneau', texte: titre }),
      fermable && creer('button', { type: 'button', classe: 'rond', html: croix, 'aria-label': 'Fermer', onclick: () => boite.close() })),
    ...contenu.filter(Boolean),
  );
  if (!boite.open) boite.showModal();
}

boite.addEventListener('cancel', (e) => { if (boite.dataset.fermable === 'non') e.preventDefault(); });
boite.addEventListener('click', (e) => { if (e.target === boite && boite.dataset.fermable === 'oui') boite.close(); });
boite.addEventListener('close', () => { surFermer?.(); surFermer = null; });

export const fermerPanneau = () => { surFermer = null; boite.close(); };
export const panneauOuvert = () => boite.open;

function choixNiveau() {
  return creer('fieldset', { classe: 'niveaux' }, creer('legend', { texte: 'Difficulté' }),
    ...Object.entries(NIVEAUX).map(([code, [nom, texte]]) => creer('label', {},
      creer('input', { type: 'radio', name: 'difficulte', value: code, checked: code === 'normal' }),
      creer('span', {}, creer('strong', { texte: nom }), creer('small', { texte })))));
}

const bouton = (texte, type = 'submit', onclick) => creer('button', { type, classe: 'principal', texte, onclick, autofocus: type === 'button' });
const erreurVide = () => creer('p', { classe: 'erreur', role: 'alert' });

function formulaire(contenu, envoyer) {
  const erreur = erreurVide();
  const f = creer('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      erreur.textContent = '';
      try {
        await envoyer(Object.fromEntries(new FormData(f)));
      } catch (err) {
        erreur.textContent = err.message;
      }
    },
  }, ...contenu, erreur);
  return f;
}

export function demanderNom(nom, envoyer, obligatoire) {
  ouvrir(obligatoire ? 'Qui entre dans le manoir ?' : 'Changer de nom', [formulaire([
    creer('label', { classe: 'champ' }, 'Ton nom', creer('input', { name: 'nom', value: nom, minlength: 2, maxlength: 16, required: true, autocomplete: 'nickname', autofocus: true })),
    bouton(obligatoire ? 'Entrer' : 'Garder ce nom'),
  ], (d) => envoyer(d.nom))], { fermable: !obligatoire });
}

export function choisirNuit(categories, lancer) {
  ouvrir('Une nuit', [
    creer('p', { texte: 'Un seul mot à trouver avant que la dernière bougie s\'éteigne.' }),
    formulaire([
      creer('label', { classe: 'champ' }, 'Catégorie', creer('select', { name: 'categorie' },
        creer('option', { value: '', texte: 'Toutes les catégories' }), ...categories.map((c) => creer('option', { value: c, texte: c })))),
      choixNiveau(), bouton('Allumer les bougies'),
    ], (d) => lancer({ mode: 'nuit', ...d })),
  ]);
}

export function choisirAscension(lancer) {
  ouvrir("L'ascension", [
    creer('p', { texte: 'Sept pièces, de la cave au toit. Les mots s\'allongent et les bougies éteintes le restent. Après chaque pièce, tu choisis un objet et une bougie se rallume.' }),
    formulaire([choixNiveau(), bouton('Descendre à la cave')], (d) => lancer({ mode: 'ascension', ...d })),
  ]);
}

export function preparerDuel(lancer) {
  ouvrir('Duel', [
    creer('p', { texte: 'Écris un mot sans le montrer, puis passe le clavier à ton ami.' }),
    formulaire([
      creer('label', { classe: 'champ' }, 'Le mot secret', creer('input', { name: 'mot', type: 'password', maxlength: 24, required: true, autocomplete: 'off', autofocus: true })),
      creer('label', { classe: 'case-a-cocher' }, creer('input', { type: 'checkbox', onchange: (e) => { boite.querySelector('[name=mot]').type = e.target.checked ? 'text' : 'password'; } }), 'Montrer le mot'),
      creer('label', { classe: 'champ' }, 'Un indice (si tu veux)', creer('input', { name: 'indice', maxlength: 80, autocomplete: 'off' })),
      choixNiveau(), bouton('Lancer le duel'),
    ], (d) => lancer({ mode: 'duel', ...d })),
  ]);
}

export function confirmerRemplacement(continuer) {
  ouvrir('Une partie est en cours', [
    creer('p', { texte: 'Si tu en commences une autre, celle-ci est perdue.' }),
    creer('div', { classe: 'boutons' }, bouton('Commencer quand même', 'button', continuer),
      creer('button', { type: 'button', texte: 'Garder ma partie', onclick: () => boite.close() })),
  ]);
}

export function montrerAide(retour) {
  const regle = (titre, texte) => creer('li', {}, creer('strong', { texte: titre }), creer('small', { texte }));
  ouvrir('Comment jouer', [
    creer('ul', { classe: 'regles' },
      regle('Trouve le mot, lettre par lettre', 'Clique sur les lettres ou tape-les au clavier. É, È et E comptent pareil.'),
      regle('Chaque erreur éteint une bougie', 'Le noir avance, et elle aussi. Sans bougie, c\'est fini.'),
      regle('Tu connais le mot ? Écris-le', 'C\'est plus de points, mais une erreur éteint deux bougies.'),
      regle('L\'indice coûte une bougie', 'Sauf en facile, où il est offert.'),
      regle('Les objets', 'Tu les trouves dans l\'ascension. Chacun sert une seule fois.'),
      regle('Les raccourcis', 'Entrée pour écrire le mot, 1 à 4 pour les objets, Échap pour la pause.')),
  ], { fermer: retour });
}

export function menuPause({ reprendre, quitter, abandonner, reglages, aide }) {
  ouvrir('Pause', [creer('div', { classe: 'liste-boutons' },
    bouton('Reprendre', 'button', () => { boite.close(); reprendre(); }),
    creer('button', { type: 'button', texte: 'Comment jouer', onclick: aide }),
    creer('button', { type: 'button', texte: 'Réglages', onclick: reglages }),
    creer('button', { type: 'button', texte: 'Retour au menu (la partie est gardée)', onclick: quitter }),
    creer('button', { type: 'button', texte: 'Abandonner la partie', onclick: abandonner }))], { fermer: reprendre });
}

export function montrerReglages(r, changer, retour) {
  const ligne = (texte, aide, champ) => creer('label', { classe: 'reglage' }, creer('span', {}, creer('strong', { texte }), aide && creer('small', { texte: aide })), champ);
  ouvrir('Réglages', [
    ligne('Volume', '', creer('input', { type: 'range', min: 0, max: 1, step: 0.05, value: r.volume, oninput: (e) => changer({ volume: +e.target.value }) })),
    ligne('Ambiance', 'Le vent et les battements de cœur.', creer('input', { type: 'range', min: 0, max: 1, step: 0.05, value: r.ambiance, oninput: (e) => changer({ ambiance: +e.target.value }) })),
    ligne('Mode calme', 'Pas de sursaut, pas d\'éclairs, et la caméra bouge moins.', creer('input', { type: 'checkbox', checked: r.calme, onchange: (e) => changer({ calme: e.target.checked }) })),
    document.fullscreenEnabled && ligne('Plein écran', '', creer('input', { type: 'checkbox', checked: !!document.fullscreenElement, onchange: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}) })),
    ligne('Image', 'Choisis « Rapide » si le jeu rame.', creer('select', { onchange: (e) => changer({ qualite: e.target.value }) },
      ...[['auto', 'Automatique'], ['haute', 'Belle'], ['basse', 'Rapide']].map(([v, t]) => creer('option', { value: v, texte: t, selected: r.qualite === v })))),
  ], { fermer: retour });
}

export function montrerCarnet(etat, changerNom) {
  const s = etat.stats;
  const taux = s.parties ? Math.round((s.victoires / s.parties) * 100) : 0;
  const chiffre = (valeur, texte) => creer('div', {}, creer('b', { texte: valeur }), creer('span', { texte }));
  const gagnes = etat.trophees.filter((t) => t.obtenu).length;
  ouvrir(`Le carnet ${/^[aeiouyhéèêàâîïôûœ]/i.test(etat.pseudo) ? "d'" : 'de '}${etat.pseudo}`, [
    creer('div', { classe: 'chiffres' }, chiffre(nombre(s.parties), s.parties > 1 ? 'parties' : 'partie'), chiffre(taux + ' %', 'de victoires'), chiffre(s.meilleure_suite, s.meilleure_suite > 1 ? 'victoires à la suite' : 'victoire à la suite'), chiffre(nombre(s.meilleur_score), 'meilleur score')),
    creer('h3', { texte: `Trophées : ${gagnes} sur ${etat.trophees.length}` }),
    creer('ul', { classe: 'trophees' }, ...etat.trophees.map((t) => creer('li', { classe: t.obtenu ? 'obtenu' : '' }, creer('span', { html: coupe }), creer('div', {}, creer('strong', { texte: t.nom }), creer('small', { texte: t.texte }))))),
    creer('h3', { texte: 'Les dix meilleurs scores' }),
    etat.scores.length ? creer('table', {}, creer('tr', {}, ...['Nom', 'Points', 'Mode', 'Mot'].map((texte) => creer('th', { texte }))),
      ...etat.scores.map((l) => creer('tr', {}, creer('td', { texte: l.pseudo }), creer('td', { texte: nombre(l.points) }),
        creer('td', { texte: MODES[l.mode] + (l.mode === 'ascension' ? `, pièce ${l.piece}` : '') }), creer('td', { texte: l.mot })))) : creer('p', { texte: 'Personne n\'a encore survécu. Joue une première nuit.' }),
    creer('div', { classe: 'boutons' }, creer('button', { type: 'button', texte: 'Changer de nom', onclick: changerNom }), creer('a', { classe: 'bouton', href: '/scores.csv', texte: 'Télécharger les scores (CSV)' })),
  ], { classe: 'large' });
}

export function choisirObjet(v, choisir) {
  ouvrir('La porte s\'ouvre', [
    creer('p', { texte: `Le mot était « ${v.mot} ». Tu trouves trois objets, mais tu n'as le temps d'en prendre qu'un.` }),
    creer('div', { classe: 'offres' }, ...v.offres.map((nom) => creer('button', { type: 'button', onclick: () => choisir(nom) },
      creer('span', { html: OBJETS[nom].dessin }), creer('strong', { texte: OBJETS[nom].nom }), creer('small', { texte: OBJETS[nom].texte })))),
  ], { fermable: false, classe: 'large' });
}

// Le résultat du mot du jour, sans donner la réponse
function texteAPartager(v) {
  const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  const resultat = v.statut === 'victoire' ? `trouvé avec ${v.erreurs} erreur${v.erreurs > 1 ? 's' : ''}` : 'elle m\'a eu';
  return `Le Manoir, mot du ${date} : ${resultat}\n${'🕯️'.repeat(v.bougies)}${'⬛'.repeat(v.max - v.bougies)} ${nombre(v.score)} points`;
}

async function partager(v, b) {
  try {
    await navigator.clipboard.writeText(texteAPartager(v));
    b.textContent = 'Copié, colle-le où tu veux';
  } catch {
    b.textContent = 'La copie est bloquée';
  }
}

export function montrerFin(etat, { rejouer, menu }) {
  const v = etat.partie, gagne = v.statut === 'victoire';
  const nouveaux = etat.trophees.filter((t) => etat.nouveaux.includes(t.code));
  const titre = gagne ? (v.mode === 'ascension' ? 'Tu as atteint le toit' : 'Le jour se lève') : 'Elle t\'a trouvé';
  ouvrir(titre, [
    creer('p', { classe: 'reponse' }, 'Le mot était ', creer('strong', { texte: v.mot })),
    v.indice && creer('p', { classe: 'rappel', texte: v.indice }),
    creer('div', { classe: 'chiffres' }, ...[[nombre(v.score), 'points'], [v.bougies, v.bougies > 1 ? 'bougies restantes' : 'bougie restante'], [v.erreurs, v.erreurs > 1 ? 'erreurs' : 'erreur']]
      .concat(v.mode === 'ascension' ? [[`${v.piece} / ${v.pieces}`, 'pièces']] : [])
      .map(([b, t]) => creer('div', {}, creer('b', { texte: b }), creer('span', { texte: t })))),
    nouveaux.length > 0 && creer('ul', { classe: 'trophees gagnes' }, ...nouveaux.map((t) => creer('li', { classe: 'obtenu' }, creer('span', { html: coupe }), creer('div', {}, creer('strong', { texte: `Trophée : ${t.nom}` }), creer('small', { texte: t.texte }))))),
    creer('div', { classe: 'boutons' }, v.mode !== 'jour' && bouton(v.mode === 'duel' ? 'Un autre duel' : 'Rejouer', 'button', rejouer),
      v.mode === 'jour' && creer('button', { type: 'button', texte: 'Copier mon résultat', onclick: (e) => partager(v, e.currentTarget) }),
      creer('button', { type: 'button', classe: v.mode === 'jour' ? 'principal' : '', texte: 'Retour au menu', onclick: menu })),
  ], { fermable: false, classe: gagne ? 'fin gagne' : 'fin perdu' });
}

