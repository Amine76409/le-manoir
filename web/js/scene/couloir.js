// Le couloir : murs, sol, plafond, portes, tableaux et la grande fenêtre du fond.
import {
  BoxGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, Shape, SphereGeometry, TorusGeometry,
} from '../../vendor/three.js';
import * as peindre from './textures.js';

export const LARGEUR = 4.8;
export const HAUTEUR = 4.1;
export const DEBUT = 4;
export const FOND = -27;

// papier peint, motif, tapis, bord du tapis (0 = hors de l'ascension)
const COULEURS = {
  0: true,
  1: ['#38463f', 'rgba(120,150,130,0.35)', '#3c4a48', '#141c1c'], // la cave
  2: ['#5d6a24', 'rgba(235,215,120,0.5)', '#7a5a1c', '#33230a'], // la cuisine
  3: ['#3a2440', 'rgba(190,146,96,0.42)', '#5c0f1b', '#2a0810'], // le salon
  4: ['#0c5a55', 'rgba(210,190,110,0.5)', '#0d5a4c', '#04211d'], // la bibliothèque
  5: ['#8c0d18', 'rgba(20,4,8,0.6)', '#a50f1c', '#1c0206'], // la chambre rouge
  6: ['#6e6250', 'rgba(60,48,36,0.55)', '#5a5142', '#241f17'], // le grenier
  7: ['#123c8c', 'rgba(190,210,255,0.45)', '#17409a', '#06102c'], // le toit
};

export function creerCouloir() {
  const g = new Group();
  const longueur = DEBUT - FOND;
  const milieu = (DEBUT + FOND) / 2;
  const bois = new MeshStandardMaterial({ color: 0x2a1710, roughness: 0.6 });
  const metal = new MeshStandardMaterial({ color: 0x9a6f35, roughness: 0.35, metalness: 0.8 });

  const moquette = new MeshStandardMaterial({ map: peindre.tapis(), roughness: 1 });

  const ajouter = (forme, matiere, x, y, z, tourX = 0, tourY = 0) => {
    const m = new Mesh(forme, matiere);
    m.position.set(x, y, z);
    m.rotation.set(tourX, tourY, 0);
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  ajouter(new PlaneGeometry(LARGEUR, longueur), new MeshStandardMaterial({ map: peindre.parquet(), roughness: 0.42 }), 0, 0, milieu, -Math.PI / 2);
  ajouter(new PlaneGeometry(1.9, longueur), moquette, 0, 0.012, milieu, -Math.PI / 2);
  ajouter(new PlaneGeometry(LARGEUR, longueur), new MeshStandardMaterial({ color: 0x1b1216, roughness: 1 }), 0, HAUTEUR, milieu, Math.PI / 2);

  const papier = new MeshStandardMaterial({ map: peindre.papierPeint(), roughness: 0.85 });
  const lambris = new MeshStandardMaterial({ map: peindre.boiserie(), roughness: 0.55 });
  for (const c of [-1, 1]) {
    const x = (c * LARGEUR) / 2;
    ajouter(new PlaneGeometry(longueur, HAUTEUR), papier, x, HAUTEUR / 2, milieu, 0, (-c * Math.PI) / 2);
    ajouter(new PlaneGeometry(longueur, 1.15), lambris, x - c * 0.03, 0.575, milieu, 0, (-c * Math.PI) / 2);
    ajouter(new BoxGeometry(0.1, 0.07, longueur), bois, x - c * 0.05, 1.17, milieu);
    ajouter(new BoxGeometry(0.22, 0.2, longueur), bois, x - c * 0.1, HAUTEUR - 0.1, milieu);
  }
  for (let z = 1; z > FOND; z -= 3.6) ajouter(new BoxGeometry(LARGEUR, 0.22, 0.3), bois, 0, HAUTEUR - 0.1, z);

  // les portes
  const portes = [];
  for (const [c, z] of [[-1, -5.4], [1, -10.8], [-1, -18.6]]) {
    const x = (c * LARGEUR) / 2;
    const porte = new Group();
    porte.position.set(x - c * 0.06, 0, z);
    porte.rotation.y = (-c * Math.PI) / 2;
    // le battant tourne autour de sa charnière, sur le côté gauche
    const charniere = new Group();
    charniere.position.x = -0.65;
    const noir = new Mesh(new PlaneGeometry(1.32, 2.75), new MeshBasicMaterial({ color: 0x020103 }));
    noir.position.set(0, 1.37, -0.03);
    porte.add(charniere, noir);
    const battant = new Mesh(new BoxGeometry(1.3, 2.7, 0.08), new MeshStandardMaterial({ color: 0x3a2015, roughness: 0.55 }));
    battant.position.set(0.65, 1.35, 0.02);
    charniere.add(battant);
    for (const [px, py, l, h] of [[0, 2, 0.95, 0.95], [0, 0.75, 0.95, 1.05]]) {
      const creux = new Mesh(new BoxGeometry(l, h, 0.03), bois);
      creux.position.set(px + 0.65, py, 0.07);
      charniere.add(creux);
    }
    const poignee = new Mesh(new SphereGeometry(0.055, 16, 12), metal);
    poignee.position.set(1.17, 1.28, 0.14);
    charniere.add(poignee);
    for (const [px, py, l, h] of [[-0.75, 1.42, 0.18, 2.84], [0.75, 1.42, 0.18, 2.84], [0, 2.88, 1.75, 0.22]]) {
      const cadre = new Mesh(new BoxGeometry(l, h, 0.16), bois);
      cadre.position.set(px, py, 0.02);
      porte.add(cadre);
    }
    g.add(porte);
    portes.push({ charniere, ouverture: 0, but: 0 });
  }

  // les tableaux : chacun a une version normale et une version maudite
  const tableaux = [];
  const places = [[1, -4.4], [-1, -8.6], [1, -7.4], [-1, -12.6], [1, -14.6], [-1, -15.4], [1, -18.4]];
  places.forEach(([c, z], i) => {
    const t = new Group();
    t.position.set((c * LARGEUR) / 2 - c * 0.05, 2.32, z);
    t.rotation.y = (-c * Math.PI) / 2;
    t.rotation.z = (i % 3 - 1) * 0.025;
    const normale = peindre.portrait(i + 2, false);
    const maudite = peindre.portrait(i + 2, true);
    const matiere = new MeshStandardMaterial({ map: normale, roughness: 0.4 });
    const image = new Mesh(new PlaneGeometry(0.98, 1.3), matiere);
    image.position.z = 0.03;
    t.add(image);
    for (const [px, py, l, h] of [[-0.55, 0, 0.13, 1.56], [0.55, 0, 0.13, 1.56], [0, 0.71, 1.2, 0.13], [0, -0.71, 1.2, 0.13]]) {
      const cadre = new Mesh(new BoxGeometry(l, h, 0.1), metal);
      cadre.position.set(px, py, 0.03);
      t.add(cadre);
    }
    g.add(t);
    tableaux.push({ groupe: t, droit: t.rotation.z, elan: 0, maudire: (oui) => { matiere.map = oui ? maudite : normale; } });
  });

  // le mur du fond et sa fenêtre en ogive
  const mur = new Shape();
  mur.moveTo(-LARGEUR / 2, 0);
  mur.lineTo(LARGEUR / 2, 0);
  mur.lineTo(LARGEUR / 2, HAUTEUR);
  mur.lineTo(-LARGEUR / 2, HAUTEUR);
  mur.closePath();
  const trou = new Shape();
  trou.moveTo(-1.25, 0.5);
  trou.lineTo(1.25, 0.5);
  trou.lineTo(1.25, 2.3);
  trou.quadraticCurveTo(1.2, 3.3, 0, 3.85);
  trou.quadraticCurveTo(-1.2, 3.3, -1.25, 2.3);
  trou.closePath();
  mur.holes.push(trou);
  ajouter(new ExtrudeGeometry(mur, { depth: 0.35, bevelEnabled: false, curveSegments: 16 }), new MeshStandardMaterial({ color: 0x241722, roughness: 0.9 }), 0, 0, FOND);

  const vitre = new MeshBasicMaterial({ map: peindre.vitrail(), fog: false });
  ajouter(new PlaneGeometry(2.7, 3.6), vitre, 0, 2.15, FOND + 0.02);
  for (const x of [-0.42, 0.42]) ajouter(new BoxGeometry(0.07, 3.3, 0.07), bois, x, 2.1, FOND + 0.12);
  for (const y of [1.3, 2.15, 3]) ajouter(new BoxGeometry(2.5, 0.06, 0.07), bois, 0, y, FOND + 0.12);

  // les toiles d'araignée dans les coins
  const fil = new MeshBasicMaterial({ map: peindre.toileAraignee(), transparent: true, side: DoubleSide, depthWrite: false, opacity: 0.35 });
  for (const [c, z, t] of [[-1, -2.8, 1.3], [1, -6.4, 1.1], [-1, -10, 1.2]]) {
    const m = ajouter(new PlaneGeometry(t, t), fil, c * (LARGEUR / 2 - t / 2 - 0.1), HAUTEUR - t / 2 - 0.15, z);
    m.rotation.set(0, c > 0 ? Math.PI : 0, 0);
  }

  // le lustre, qui se balance
  const lustre = new Group();
  lustre.position.set(0, HAUTEUR, -8.8);
  const chaine = new Mesh(new CylinderGeometry(0.015, 0.015, 0.9), metal);
  chaine.position.y = -0.45;
  const anneau = new Mesh(new TorusGeometry(0.55, 0.035, 8, 32), metal);
  anneau.position.y = -0.95;
  anneau.rotation.x = Math.PI / 2;
  lustre.add(chaine, anneau);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cire = new Mesh(new CylinderGeometry(0.03, 0.035, 0.17), new MeshStandardMaterial({ color: 0x9d9282 }));
    cire.position.set(Math.cos(a) * 0.55, -0.84, Math.sin(a) * 0.55);
    lustre.add(cire);
  }
  g.add(lustre);

  // chaque pièce de l'ascension a ses couleurs, peintes la première fois qu'on y entre
  const dejaPeintes = { 0: [papier.map, moquette.map] };
  const decorer = (piece) => {
    if (!COULEURS[piece]) piece = 0;
    if (!dejaPeintes[piece]) {
      const [mur, dore, sol, bord] = COULEURS[piece];
      dejaPeintes[piece] = [peindre.papierPeint(mur, dore), peindre.tapis(sol, bord)];
    }
    [papier.map, moquette.map] = dejaPeintes[piece];
  };

  return { groupe: g, tableaux, portes, lustre, vitre, decorer };
}
