// L'écran de jeu : le mot, le clavier, les bougies et les objets.
import { bougie, OBJETS, plume } from './icones.js';
import { $, creer, nombre, pluriel } from './outils.js';

const RANGS = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'];

export class EcranJeu {
  constructor(actions) {
    this.actions = actions;
    this.touches = {};
    this.vues = 0; // cases déjà montrées, pour animer seulement les nouvelles

    for (let i = 0; i < 6; i++) $('#bougies').append(creer('span', { classe: 'bougie', html: bougie }));
    for (const rang of RANGS) {
      const ligne = creer('div', { classe: 'rang' });
      for (const l of rang) {
        this.touches[l] = creer('button', { type: 'button', texte: l, onclick: () => actions.lettre(l) });
        ligne.append(this.touches[l]);
      }
      $('#clavier').append(ligne);
    }
    $('#proposer').addEventListener('submit', (e) => {
      e.preventDefault();
      const champ = $('#mot-entier');
      if (champ.value.trim()) actions.mot(champ.value);
      champ.value = '';
      champ.blur();
    });
    $('#lire-indice').addEventListener('click', () => actions.indice());
  }

  dessiner(v, evenement) {
    const finie = v.statut !== 'en cours';
    document.body.dataset.danger = v.bougies <= 2 && !finie ? 'oui' : 'non';
    this.dessinerMot(v);
    document.title = finie ? 'Le Manoir' : `${pluriel(v.bougies, 'bougie')} | Le Manoir`;

    // les bougies
    $('#bougies').querySelectorAll('.bougie').forEach((b, i) => b.classList.toggle('eteinte', i >= v.bougies));
    $('#bougies').setAttribute('aria-label', pluriel(v.bougies, 'bougie') + ' sur 6');
    $('#sel').hidden = !v.protege;

    // le clavier
    for (const [l, t] of Object.entries(this.touches)) {
      const bonne = v.bonnes.includes(l), mauvaise = v.mauvaises.includes(l);
      t.classList.toggle('bonne', bonne);
      t.classList.toggle('mauvaise', mauvaise);
      t.disabled = bonne || mauvaise || finie;
    }

    // en haut : où on est, et les points
    $('#lieu').textContent = v.mode === 'ascension' ? v.nom_piece : { nuit: 'Une nuit', jour: 'Le mot du jour', duel: 'Le duel' }[v.mode];
    $('#detail').textContent = v.mode === 'ascension' ? `Pièce ${v.piece} sur ${v.pieces}, catégorie : ${v.categorie}` : v.mode === 'duel' ? 'Un ami a choisi ce mot' : `Catégorie : ${v.categorie}`;
    $('#points').textContent = nombre(v.score);
    $('#serie').textContent = v.serie >= 2 ? `${v.serie} bonnes lettres à la suite` : '';

    // l'indice
    $('#indice').textContent = v.indice;
    $('#indice').hidden = !v.indice;
    $('#lire-indice').hidden = !v.a_payer || finie;
    $('#lire-indice').disabled = v.bougies < 2;
    const possible = v.bougies >= 2 && !finie;
    $('#mot-entier').disabled = !possible;
    $('#proposer button').disabled = !possible;
    $('#mot-entier').placeholder = possible || finie ? 'Je connais le mot' : 'Il faut 2 bougies';

    // les objets
    $('#objets').replaceChildren(...v.objets.map((nom) => creer('button', {
      type: 'button', classe: 'objet', title: OBJETS[nom].texte, 'aria-label': `${OBJETS[nom].nom} : ${OBJETS[nom].texte}`,
      disabled: finie, onclick: () => this.actions.objet(nom),
    }, creer('span', { html: OBJETS[nom].dessin }), creer('span', { texte: OBJETS[nom].nom }))));

    this.lancerSouffle(v);
    if (evenement) this.raconter(evenement, v);
  }

  dessinerMot(v) {
    const zone = $('#mot');
    const nouveau = zone.children.length !== v.cases.length || this.partie !== v.piece + v.mode;
    this.partie = v.piece + v.mode;
    if (nouveau) {
      zone.replaceChildren(...v.cases.map((_, i) => {
        const c = creer('span', { classe: 'case arrive' });
        c.style.animationDelay = i * 45 + 'ms';
        return c;
      }));
    }
    zone.style.setProperty('--n', Math.max(7, v.cases.length));
    v.cases.forEach((k, i) => {
      const c = zone.children[i];
      const avant = c.textContent;
      c.classList.toggle('signe', k.signe);
      c.classList.toggle('ratee', k.ratee);
      if (avant === k.lettre) return;
      c.textContent = k.lettre;
      if (k.lettre && !k.signe) {
        c.classList.remove('arrive', 'trouvee');
        void c.offsetWidth; // relance l'animation
        c.style.animationDelay = (nouveau ? 0 : i * 40) + 'ms';
        c.classList.add('trouvee');
      }
    });
    zone.setAttribute('aria-label', 'Mot à trouver : ' + v.cases.map((k) => k.lettre || 'vide').join(' '));
  }

  // le compte à rebours du vent, en cauchemar
  lancerSouffle(v) {
    clearTimeout(this.minuteur);
    const barre = $('#souffle');
    barre.hidden = !v.delai;
    if (!v.delai) return;
    const trait = barre.querySelector('i');
    trait.getAnimations().forEach((a) => a.cancel());
    trait.animate([{ transform: `scaleX(${v.reste / v.delai})` }, { transform: 'scaleX(0)' }], { duration: v.reste, fill: 'forwards' });
    this.minuteur = setTimeout(() => this.actions.souffle(), v.reste + 60);
  }

  arreter() { clearTimeout(this.minuteur); }

  // une phrase courte pour dire ce qui se passe
  raconter(e, v) {
    const reste = v.bougies > 1 ? `Il en reste ${v.bougies}.` : v.bougies === 1 ? "C'est la dernière." : '';
    const fois = e.nombre > 1 ? `${e.nombre} fois ` : '';
    const textes = {
      juste: e.lettre ? `${e.lettre} est ${fois}dans le mot. +${e.points}` : '',
      rate: e.eteintes > 1 ? `Ce n'est pas le mot, deux bougies s'éteignent. ${reste}` : `Pas de ${e.lettre}, une bougie s'éteint. ${reste}`,
      protege: "Le sel t'a protégé. Elle n'a pas bougé.",
      vent: `Tu as trop attendu, le vent souffle une bougie. ${reste}`,
      indice: `L'indice t'a coûté une bougie. ${reste}`,
      allumettes: 'Une bougie se rallume. Elle recule.',
      miroir: `Le miroir montre un ${e.lettre}.`,
      sel: 'Le cercle est tracé. Ta prochaine erreur ne compte pas.',
      cloche: 'La cloche sonne : les voyelles se montrent.',
      corbeau: 'Le corbeau emporte de mauvaises lettres.',
      journal: 'Une page du journal parle de ce mot.',
      entree: `Tu entres : ${v.nom_piece.toLowerCase()}. Une bougie se rallume.`,
      debut: v.difficulte === 'cauchemar' ? 'Ne traîne pas : le vent se lève.' : 'Elle est au fond du couloir. Trouve le mot.',
    };
    this.dire(textes[e.type] || '', ['rate', 'vent'].includes(e.type));
  }

  dire(texte, mauvais) {
    const m = $('#message');
    m.textContent = texte;
    m.classList.toggle('mauvais', !!mauvais);
    m.getAnimations().forEach((a) => a.cancel());
    m.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260 });
  }
}

$('#proposer button').innerHTML = plume;
