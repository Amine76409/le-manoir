// La créature : un masque de porcelaine, des bois de cerf, et une robe qui flotte.
import {
  AdditiveBlending, CatmullRomCurve3, ConeGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshStandardMaterial, PointLight,
  SphereGeometry, Sprite, SpriteMaterial, TubeGeometry, Vector2, Vector3,
} from '../../vendor/three.js';
import { hasardFixe, masque, rondFlou } from './textures.js';

const v = (x, y, z) => new Vector3(x, y, z);

export function creerCreature(scene) {
  const corps = new Group();
  const tissu = new MeshStandardMaterial({ color: 0x15101c, roughness: 0.95, side: DoubleSide, transparent: true });
  const os = new MeshStandardMaterial({ color: 0x6d5c4a, roughness: 0.7, transparent: true });
  const chair = new MeshStandardMaterial({ color: 0x2b2329, roughness: 0.8, transparent: true });

  // la robe
  const profil = [[0.02, 2.28], [0.17, 2.24], [0.27, 2.1], [0.43, 1.92], [0.42, 1.7], [0.34, 1.4], [0.36, 1.05], [0.45, 0.65], [0.6, 0.28], [0.74, 0.02]];
  const robe = new Mesh(new LatheGeometry(profil.map((p) => new Vector2(p[0], p[1])), 40), tissu);
  robe.castShadow = true;
  const repos = robe.geometry.attributes.position.array.slice();
  corps.add(robe);

  // la tête
  const tete = new Group();
  tete.position.set(0, 2.38, 0.1);
  const crane = new Mesh(new SphereGeometry(0.235, 24, 18), tissu);
  crane.scale.set(0.95, 1.2, 0.95);
  crane.position.z = -0.05;
  crane.castShadow = true;
  const visage = new Mesh(
    new SphereGeometry(0.27, 32, 32, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.14, Math.PI * 0.72),
    new MeshStandardMaterial({ map: masque(), transparent: true, alphaTest: 0.4, roughness: 0.38, side: DoubleSide }),
  );
  visage.scale.set(0.9, 1.38, 0.82);
  visage.position.z = 0.015;
  tete.add(crane, visage);

  // les yeux : deux points rouges au fond des orbites
  const flou = rondFlou();
  const yeux = [-1, 1].map((c) => {
    const oeil = new Mesh(new SphereGeometry(0.017, 12, 10), new MeshStandardMaterial({ color: 0x200000, emissive: 0xff2a12, emissiveIntensity: 9, transparent: true }));
    oeil.position.set(c * 0.083, 0.083, 0.225);
    const lueur = new Sprite(new SpriteMaterial({ map: flou, color: 0xff2412, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false }));
    lueur.scale.setScalar(0.2);
    lueur.position.copy(oeil.position);
    lueur.position.z += 0.03;
    tete.add(oeil, lueur);
    return { oeil, lueur };
  });

  // une lueur devant le masque, sinon on ne voit que du noir
  // l'éclair montre son visage un court instant
  const lueurMasque = new PointLight(0xffb98a, 0.5, 2.2, 1.6);
  lueurMasque.position.set(0.18, -0.28, 0.72);
  tete.add(lueurMasque);

  // les bois, qui poussent en branches
  const r = hasardFixe(13);
  const branche = (cote, depart, sens, longueur, epaisseur, niveau) => {
    const points = [depart];
    let p = depart.clone(), d = sens.clone();
    for (let i = 0; i < 4; i++) {
      d.add(v(cote * (0.1 - i * 0.12) + (r() - 0.5) * 0.2, 0.2, (r() - 0.5) * 0.25)).normalize();
      p = p.clone().add(d.clone().multiplyScalar(longueur / 4));
      points.push(p);
    }
    const bois = new Mesh(new TubeGeometry(new CatmullRomCurve3(points), 10, epaisseur, 7), os);
    bois.castShadow = true;
    tete.add(bois);
    const pointe = new Mesh(new ConeGeometry(epaisseur, epaisseur * 5, 7), os);
    pointe.position.copy(p).add(d.clone().multiplyScalar(epaisseur * 2));
    pointe.quaternion.setFromUnitVectors(v(0, 1, 0), d);
    tete.add(pointe);
    if (niveau > 0) {
      for (const k of [1, 2, 3]) {
        branche(cote, points[k], v(cote * (k === 2 ? -0.35 : 0.85), 0.75, 0.25 + r() * 0.3), longueur * (0.34 + r() * 0.16), epaisseur * 0.62, niveau - 1);
      }
    }
  };
  for (const c of [-1, 1]) branche(c, v(c * 0.13, 0.2, -0.02), v(c * 0.95, 0.65, 0), 0.92, 0.028, 1);
  corps.add(tete);

  // les bras, trop longs, et leurs doigts
  const bras = [-1, 1].map((c) => {
    const b = new Group();
    b.position.set(c * 0.38, 1.98, 0.02);
    const manche = new Mesh(new TubeGeometry(new CatmullRomCurve3([v(0, 0, 0), v(c * 0.16, -0.3, 0.05), v(c * 0.12, -0.72, 0.16), v(c * 0.08, -1.05, 0.3)]), 16, 0.052, 8), chair);
    manche.castShadow = true;
    b.add(manche);
    for (let i = 0; i < 5; i++) {
      const e = (i - 2) * 0.035;
      const doigt = new Mesh(new TubeGeometry(new CatmullRomCurve3([v(c * 0.08 + e, -1.03, 0.3), v(c * 0.08 + e * 2, -1.22, 0.37), v(c * 0.06 + e * 2.3, -1.42, 0.35)]), 8, 0.013, 6), chair);
      const griffe = new Mesh(new ConeGeometry(0.013, 0.13, 6), os);
      griffe.position.set(c * 0.06 + e * 2.3, -1.47, 0.34);
      griffe.rotation.x = Math.PI + 0.15;
      b.add(doigt, griffe);
    }
    corps.add(b);
    return b;
  });

  corps.traverse((m) => { if (m.isMesh) m.frustumCulled = false; });
  scene.add(corps);

  const matieres = [tissu, os, chair, visage.material, ...yeux.map((y) => y.oeil.material)];
  return {
    corps, tete, presence: 1, colere: 0, butPresence: 1, descente: 0, eclair: 0,

    placer(z) { corps.position.set(Math.sin(z * 1.7) * 0.32, 0, z); },

    animer(temps, dt, camera) {
      // le bas de la robe flotte
      const p = robe.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = repos[i * 3], y = repos[i * 3 + 1], z = repos[i * 3 + 2];
        const bas = Math.max(0, 1.7 - y) / 1.7;
        const a = Math.atan2(z, x);
        const onde = 1 + bas * 0.13 * Math.sin(a * 7 + temps * 1.3) + bas * bas * 0.12 * Math.sin(a * 3 - temps * 2.1 + y * 3);
        p.setXYZ(i, x * onde, y + bas * bas * 0.07 * Math.sin(a * 11 + 1), z * onde);
      }
      p.needsUpdate = true;

      corps.position.y = Math.sin(temps * 0.9) * 0.035 - this.descente;
      // la tête suit le joueur, et penche d'un côté
      const dx = camera.position.x - corps.position.x, dz = camera.position.z - corps.position.z;
      corps.rotation.y = Math.atan2(dx, dz);
      tete.rotation.z = Math.sin(temps * 0.37) * 0.2 + (Math.sin(temps * 0.83) > 0.97 ? 0.35 : 0);
      tete.rotation.x = 0.06 + Math.sin(temps * 0.6) * 0.05 - this.colere * 0.12;
      bras.forEach((b, i) => {
        const c = i ? 1 : -1;
        b.rotation.x = -0.08 + Math.sin(temps * 0.8 + i) * 0.05 - this.colere * 1.5 - this.eclair * 0.8;
        b.rotation.z = c * (0.05 + Math.sin(temps * 0.7 + i * 2) * 0.04 + this.colere * 0.35);
      });

      this.presence += (this.butPresence - this.presence) * Math.min(1, dt * 1.6);
      for (const m of matieres) m.opacity = this.presence;
      lueurMasque.intensity = (0.5 + this.colere * 1.5 + this.eclair * 4) * this.presence;
      const clignote = Math.sin(temps * 0.71) > 0.985 ? 0 : 1;
      for (const y of yeux) {
        y.oeil.visible = clignote === 1;
        y.lueur.material.opacity = clignote * this.presence * (0.55 + this.colere * 0.4 + Math.sin(temps * 3) * 0.08);
      }
      corps.visible = this.presence > 0.02;
    },
  };
}
