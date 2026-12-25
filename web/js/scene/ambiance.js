// Ce qui vit autour : la poussière, la pluie, les rayons de lune et les chauves-souris.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial,
  PlaneGeometry, Points, PointsMaterial, ShaderMaterial,
} from '../../vendor/three.js';
import { FOND, HAUTEUR, LARGEUR } from './couloir.js';
import { hasardFixe, rondFlou } from './textures.js';

export function creerPoussiere(scene) {
  const r = hasardFixe(99);
  const nombre = 420;
  const places = new Float32Array(nombre * 3);
  for (let i = 0; i < nombre; i++) {
    places[i * 3] = (r() - 0.5) * LARGEUR;
    places[i * 3 + 1] = r() * HAUTEUR;
    places[i * 3 + 2] = -r() * 22 + 1;
  }
  const forme = new BufferGeometry();
  forme.setAttribute('position', new BufferAttribute(places, 3));
  const points = new Points(forme, new PointsMaterial({ map: rondFlou(), color: 0xffc58a, size: 0.035, transparent: true, opacity: 0.5, depthWrite: false, blending: AdditiveBlending }));
  scene.add(points);
  return {
    matiere: points.material,
    // "aube" va de 0 à 1 : au lever du jour, la poussière devient dorée et remonte
    animer(temps, dt, aube) {
      points.material.size = 0.035 + aube * 0.03;
      for (let i = 0; i < nombre; i++) {
        places[i * 3] += Math.sin(temps * 0.3 + i) * dt * 0.05;
        places[i * 3 + 1] -= dt * (0.02 + (i % 7) * 0.006) * (1 - aube * 9);
        if (places[i * 3 + 1] < 0) places[i * 3 + 1] = HAUTEUR;
        if (places[i * 3 + 1] > HAUTEUR) places[i * 3 + 1] = 0;
      }
      forme.attributes.position.needsUpdate = true;
    },
  };
}

// La pluie qui coule sur la vitre du fond
export function creerPluie(scene) {
  const matiere = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { temps: { value: 0 }, force: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float temps; uniform float force;
      float h(float n) { return fract(sin(n * 91.7) * 43758.5); }
      void main() {
        float a = 0.0;
        for (int k = 0; k < 3; k++) {
          float f = float(k);
          float col = floor(vUv.x * (34.0 + f * 22.0));
          float g = h(col + f * 50.0);
          float y = fract(vUv.y * (1.4 + f) + temps * (0.5 + g * 0.9) + g * 9.0);
          float x = abs(fract(vUv.x * (34.0 + f * 22.0)) - 0.5);
          a += (1.0 - smoothstep(0.0, 0.22, y)) * (1.0 - smoothstep(0.02, 0.22, x)) * step(0.45, g) * (0.5 - f * 0.12);
        }
        gl_FragColor = vec4(0.8, 0.88, 1.0, a * force);
      }`,
  });
  const m = new Mesh(new PlaneGeometry(2.6, 3.5), matiere);
  m.position.set(0, 2.15, FOND + 0.06);
  scene.add(m);
  return matiere.uniforms;
}

// Les rayons de lune : des voiles transparents qui partent de la fenêtre
export function creerRayons(scene) {
  const matiere = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    uniforms: { temps: { value: 0 }, force: { value: 1 }, couleur: { value: [0.42, 0.56, 1.0] } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float temps; uniform float force; uniform vec3 couleur;
      void main() {
        float a = smoothstep(0.0, 1.0, vUv.y) * smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x));
        a *= 0.75 + 0.25 * sin(vUv.x * 20.0 + temps * 0.4);
        gl_FragColor = vec4(couleur, a * 0.13 * force);
      }`,
  });
  const g = new Group();
  for (const x of [-0.8, 0, 0.8]) {
    const m = new Mesh(new PlaneGeometry(0.75, 12), matiere);
    m.position.set(x, 1.55, FOND + 5.8);
    m.rotation.x = -Math.PI / 2 + 0.24;
    m.rotation.order = 'YXZ';
    m.scale.y = -1;
    g.add(m);
  }
  scene.add(g);
  return matiere.uniforms;
}

// Des chauves-souris passent de temps en temps
export function creerChauvesSouris(scene) {
  const matiere = new MeshBasicMaterial({ color: 0x050308, side: DoubleSide });
  const aile = new BufferGeometry();
  aile.setAttribute('position', new BufferAttribute(new Float32Array([
    0, 0, -0.05, 0.16, 0.05, -0.06, 0.08, 0, 0.05,
    0.16, 0.05, -0.06, 0.34, 0.01, 0.02, 0.08, 0, 0.05,
    0.16, 0.05, -0.06, 0.2, 0, 0.08, 0.08, 0, 0.05,
  ]), 3));
  const vol = Array.from({ length: 6 }, (_, i) => {
    const g = new Group();
    const gauche = new Mesh(aile, matiere), droite = new Mesh(aile, matiere);
    gauche.scale.x = -1;
    g.add(gauche, droite);
    g.visible = false;
    scene.add(g);
    return { g, gauche, droite, retard: i * 0.22, i };
  });
  let debut = -99;
  return {
    lancer(temps) { debut = temps; },
    animer(temps) {
      for (const c of vol) {
        const t = (temps - debut - c.retard) / 2.6;
        c.g.visible = t > 0 && t < 1;
        if (!c.g.visible) continue;
        c.g.position.set(Math.sin(t * 9 + c.i * 2) * 1.2, 2.9 + Math.sin(t * 14 + c.i) * 0.45, FOND + 3 + t * 29);
        const a = Math.sin(temps * 32 + c.i) * 0.9;
        c.gauche.rotation.z = -a;
        c.droite.rotation.z = a;
      }
    },
  };
}
