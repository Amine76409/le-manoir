// Le metteur en scène : il relie le couloir, les bougies, la créature et la caméra.
import {
  ACESFilmicToneMapping, Color, FogExp2, HemisphereLight, MathUtils, PerspectiveCamera, Scene, SpotLight, WebGLRenderer,
} from '../../vendor/three.js';
import { creerChauvesSouris, creerPluie, creerPoussiere, creerRayons } from './ambiance.js';
import { creerBougies } from './bougies.js';
import { creerCouloir, FOND } from './couloir.js';
import { creerCreature } from './creature.js';
import { creerImage } from './image.js';

// où se tient la créature selon le nombre de bougies allumées
const PLACES = [-3.2, -6.4, -9.4, -12.6, -16.4, -20.4, -23.6];

const NUIT = { fond: new Color(0x0a0712), haut: new Color(0x5a4d86), bas: new Color(0x1c1016) };
const AUBE = { fond: new Color(0xd99a62), haut: new Color(0xffd9a8), bas: new Color(0x8a5a3c) };

export class Manoir {
  constructor(toile, options) {
    this.options = options; // { calme, qualite }
    this.rendu = new WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
    this.rendu.toneMapping = ACESFilmicToneMapping;
    this.rendu.toneMappingExposure = 1.25;
    this.rendu.shadowMap.enabled = true;

    this.scene = new Scene();
    this.scene.background = NUIT.fond.clone();
    this.scene.fog = new FogExp2(NUIT.fond.clone(), 0.034);
    this.camera = new PerspectiveCamera(58, 1, 0.1, 60);
    this.ciel = new HemisphereLight(NUIT.haut.clone(), NUIT.bas.clone(), 0.55);
    this.scene.add(this.ciel);

    // la lune, derrière la créature : c'est elle qui dessine sa silhouette et son ombre
    this.lune = new SpotLight(0x86a4ff, 40, 42, 0.42, 0.7, 1.35);
    this.lune.position.set(0.5, 3.5, FOND - 0.6);
    this.lune.target.position.set(0, 0.4, -8);
    this.lune.castShadow = true;
    this.lune.shadow.mapSize.set(1024, 1024);
    this.lune.shadow.bias = -0.002;
    this.lune.shadow.camera.near = 1.2;
    this.scene.add(this.lune, this.lune.target);

    this.couloir = creerCouloir();
    this.scene.add(this.couloir.groupe);
    this.bougies = creerBougies(this.scene);
    this.creature = creerCreature(this.scene);
    this.poussiere = creerPoussiere(this.scene);
    this.pluie = creerPluie(this.scene);
    this.rayons = creerRayons(this.scene);
    this.chauves = creerChauvesSouris(this.scene);
    this.image = creerImage(this.rendu, this.scene, this.camera);

    this.nombre = 6;
    this.z = PLACES[6];
    this.creature.placer(this.z);
    this.temps = 0;
    this.souris = { x: 0, y: 0 };
    this.regard = { x: 0, y: 0 };
    this.decalage = { x: 0.17, y: 0 };
    this.butDecalage = { x: 0.17, y: 0 };
    this.avance = 0;
    this.secousse = 0;
    this.panne = 0; // les lumières baissent un instant
    this.eclair = 0;
    this.prochainEclair = 9;
    this.aube = 0;
    this.butAube = 0;
    this.attaque = null;
    this.noir = 0;
    this.butNoir = 0;
    this.quandEclair = () => {};
    this.mesures = [];

    addEventListener('resize', () => this.taille());
    addEventListener('pointermove', (e) => {
      this.souris.x = (e.clientX / innerWidth) * 2 - 1;
      this.souris.y = (e.clientY / innerHeight) * 2 - 1;
    });
    this.regler(options);
    this.dernier = performance.now();
    this.rendu.setAnimationLoop((t) => this.boucle(t));
  }

  regler(options) {
    this.options = { ...this.options, ...options };
    this.belle = this.options.qualite !== 'basse';
    this.rendu.shadowMap.autoUpdate = this.belle;
    this.taille();
  }

  taille() {
    const ratio = Math.min(devicePixelRatio || 1, this.belle ? 1.75 : 1);
    this.rendu.setPixelRatio(ratio);
    this.rendu.setSize(innerWidth, innerHeight, false);
    this.image.taille(innerWidth, innerHeight, ratio);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.fov = innerWidth < innerHeight ? 74 : 58;
  }

  // au menu, le couloir est à droite ; en jeu, il monte pour laisser la place au clavier
  cadrer(vue) {
    const debout = innerWidth < innerHeight;
    this.butDecalage = vue === 'menu' ? { x: debout ? 0 : 0.17, y: debout ? 0.27 : 0 } : { x: 0, y: debout ? 0.2 : 0.17 };
  }

  // remet le décor pour une nouvelle partie
  commencer(nombre, piece = 0) {
    this.couloir.decorer(piece);
    this.attaque = null;
    this.butNoir = 0;
    this.butAube = 0;
    this.creature.butPresence = 1;
    this.creature.colere = 0;
    this.creature.descente = 0;
    this.poserBougies(nombre, false);
    this.z = PLACES[nombre];
    this.creature.placer(this.z);
    this.maudireTableaux();
  }

  poserBougies(nombre, avecPeur = true) {
    const avant = this.nombre;
    this.nombre = MathUtils.clamp(nombre, 0, 6);
    this.bougies.forEach((b, i) => (i < this.nombre ? b.allumer() : b.eteindre()));
    // les portes s'ouvrent une par une : 4 bougies, puis 3, puis 2
    this.couloir.portes.forEach((p, i) => { p.but = this.nombre <= 2 + i && !this.butAube ? 0.5 + i * 0.12 : 0; });
    if (avecPeur && this.nombre < avant) {
      this.panne = 1;
      if (!this.options.calme) for (const c of this.couloir.tableaux) c.elan = 1;
      this.secousse = this.options.calme ? 0 : 0.5;
    }
    this.maudireTableaux();
  }

  maudireTableaux() {
    // les tableaux changent dans la partie sombre du couloir
    const limite = this.nombre >= 6 ? -99 : [2, -3.6, -5.6, -8.6, -12, -16][this.nombre];
    for (const t of this.couloir.tableaux) t.maudire(t.groupe.position.z < limite);
  }

  // une bonne lettre : les flammes grandissent un instant
  reussir() { this.joie = 1; }

  passerPorte() {
    this.butNoir = 1;
    this.chauves.lancer(this.temps + 0.7);
    return new Promise((fini) => setTimeout(() => {
      this.avance = 2.2;
      this.butNoir = 0;
      fini();
    }, 650));
  }

  gagner() {
    this.butAube = 1;
    this.creature.butPresence = 0;
    this.poserBougies(6, false);
  }

  // la créature arrive. En mode calme, le couloir devient simplement noir.
  perdre() {
    this.poserBougies(0, false);
    if (this.options.calme) {
      this.butNoir = 0.86;
      return 900;
    }
    this.attaque = { debut: this.temps, depart: this.z };
    this.butDecalage = { x: 0, y: 0 };
    return 2100;
  }

  tonnerre() {
    if (this.options.calme) return;
    this.eclair = 1;
    this.quandEclair();
  }

  boucle(maintenant) {
    const dt = Math.min(0.05, (maintenant - this.dernier) / 1000);
    this.surveiller(maintenant - this.dernier);
    this.dernier = maintenant;
    this.avancer(dt);
    this.dessiner();
  }

  // si l'ordinateur a du mal, on baisse la qualité tout seul
  surveiller(ms) {
    if (this.options.qualite !== 'auto' || !this.belle || document.hidden || ms > 900) return;
    this.mesures.push(ms);
    if (this.mesures.length < 90) return;
    const triees = [...this.mesures].sort((a, b) => a - b);
    this.mesures = [];
    if (triees[45] > 34) {
      this.belle = false;
      this.rendu.shadowMap.autoUpdate = false;
      this.taille();
    }
  }

  avancer(dt) {
    const t = (this.temps += dt);
    const vers = (a, b, vitesse) => a + (b - a) * Math.min(1, dt * vitesse);
    const peur = this.butAube ? 0 : 1 - this.nombre / 6;

    this.aube = vers(this.aube, this.butAube, 0.8);
    this.noir = vers(this.noir, this.butNoir, 5);
    this.panne = Math.max(0, this.panne - dt * 1.1);
    this.joie = Math.max(0, (this.joie || 0) - dt * 2);
    this.secousse = Math.max(0, this.secousse - dt * 0.8);
    this.avance = vers(this.avance, 0, 1.4);

    // la créature profite de la panne pour changer de place
    const but = PLACES[this.nombre];
    if (!this.attaque && Math.abs(but - this.z) > 0.02 && (this.panne < 0.75 || but < this.z)) {
      this.z = vers(this.z, but, 7);
      this.creature.placer(this.z);
    }
    if (this.attaque) this.animerAttaque(t - this.attaque.debut);

    const baisse = this.panne > 0 ? 0.35 + 0.65 * Math.abs(Math.sin(t * 27) * Math.sin(t * 11)) : 1;
    for (const b of this.bougies) {
      b.animer(t, dt, 1 - peur);
      const l = b.groupe.children.find((o) => o.isPointLight);
      l.intensity *= (this.panne > 0.15 ? baisse : 1) * (1 + this.joie * 0.9);
    }
    this.creature.eclair = this.eclair;
    this.creature.animer(t, dt, this.camera);
    this.poussiere.animer(t, dt, this.aube);
    this.poussiere.matiere.opacity = 0.42 + this.aube * 0.5;
    this.couloir.portes.forEach((p) => {
      p.ouverture = vers(p.ouverture, p.but, 1.1);
      p.charniere.rotation.y = -p.ouverture;
    });
    this.couloir.tableaux.forEach((c, i) => {
      c.elan = vers(c.elan, 0, 1.3);
      c.groupe.rotation.z = c.droit + Math.sin(t * 8 + i) * c.elan * 0.16;
    });
    this.chauves.animer(t);
    this.couloir.lustre.rotation.z = Math.sin(t * 0.7) * (0.025 + peur * 0.06);
    this.couloir.lustre.rotation.x = Math.sin(t * 0.53) * 0.02;
    this.pluie.temps.value = t;
    this.pluie.force.value = 1 - this.aube;
    this.rayons.temps.value = t;

    this.orage(dt, t);
    this.lumieres();
    this.placerCamera(dt, t, peur);

    const r = this.image.reglages;
    r.temps.value = t % 10;
    r.peur.value = this.options.calme ? peur * 0.3 : Math.min(1, peur + this.secousse * 0.6);
    r.aube.value = this.aube;
    r.noir.value = this.noir;
  }

  orage(dt, t) {
    this.eclair = Math.max(0, this.eclair - dt * 1.8);
    this.prochainEclair -= dt;
    if (this.prochainEclair < 0) {
      this.prochainEclair = 16 + Math.random() * 22;
      if (!this.butAube) this.tonnerre();
      if (Math.random() > 0.5) this.chauves.lancer(t);
    }
  }

  lumieres() {
    const a = this.aube;
    this.scene.fog.color.lerpColors(NUIT.fond, AUBE.fond, a * 0.75);
    this.scene.background.copy(this.scene.fog.color);
    this.ciel.color.lerpColors(NUIT.haut, AUBE.haut, a);
    this.ciel.groundColor.lerpColors(NUIT.bas, AUBE.bas, a);
    this.ciel.intensity = 0.55 + a * 1.5 + this.eclair * 0.7;
    this.lune.color.setRGB(0.52 + a * 0.48, 0.64 + a * 0.1, 1 - a * 0.6);
    this.lune.intensity = 40 + a * 90 + this.eclair * 170;
    this.couloir.vitre.color.setRGB(0.8 + a * 1.9 + this.eclair * 1.6, 0.85 + a * 0.65 + this.eclair * 1.7, 1 - a * 0.45 + this.eclair * 2);
    this.rayons.force.value = 1 + a * 3.4 + this.eclair * 2.5;
    this.rayons.couleur.value = [0.42 + a * 0.58, 0.56 + a * 0.14, 1 - a * 0.62];
  }

  // elle court, puis son visage remplit l'écran
  animerAttaque(t) {
    const c = this.creature;
    c.colere = Math.min(1, t * 1.3);
    const u = MathUtils.clamp((t - 0.55) / 0.75, 0, 1);
    const z = MathUtils.lerp(this.attaque.depart, 0.42, u * u);
    c.placer(z);
    c.corps.position.x *= 1 - u;
    c.descente = u * 0.72;
    if (u > 0.5) this.secousse = 1;
    if (t > 1.75) {
      this.butNoir = 0.3;
      this.secousse = 0;
    }
  }

  placerCamera(dt, t, peur) {
    const douceur = Math.min(1, dt * 2.5);
    this.regard.x += (this.souris.x - this.regard.x) * douceur;
    this.regard.y += (this.souris.y - this.regard.y) * douceur;
    const bouge = this.options.calme ? 0.25 : 1;
    const s = this.secousse * bouge;
    this.camera.position.set(
      Math.sin(t * 0.45) * 0.05 * bouge + this.regard.x * 0.16 + (Math.random() - 0.5) * s * 0.06,
      1.66 + Math.sin(t * 0.9) * 0.018 * bouge + (Math.random() - 0.5) * s * 0.06,
      1.5 + this.avance + Math.sin(t * 0.3) * 0.08 * bouge,
    );
    this.camera.lookAt(this.regard.x * 1.1, 1.62 - this.regard.y * 0.35 + (this.attaque ? 0.05 : 0), -9);
    this.camera.rotation.z += Math.sin(t * 0.6) * 0.006 * bouge * (1 + peur * 2);

    for (const axe of ['x', 'y']) this.decalage[axe] += (this.butDecalage[axe] - this.decalage[axe]) * Math.min(1, dt * 3);
    this.camera.setViewOffset(innerWidth, innerHeight, -this.decalage.x * innerWidth, this.decalage.y * innerHeight, innerWidth, innerHeight);
  }

  dessiner() {
    if (this.belle) this.image.dessiner();
    else {
      this.rendu.render(this.scene, this.camera);
      this.rendu.domElement.style.opacity = String(1 - this.noir);
    }
  }
}
