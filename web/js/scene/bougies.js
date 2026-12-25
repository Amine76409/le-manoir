// Les 6 bougies. Elles s'éteignent de la plus loin à la plus proche :
// c'est le noir qui avance vers le joueur.
import {
  AdditiveBlending, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, PlaneGeometry,
  PointLight, ShaderMaterial, Sprite, SpriteMaterial, SphereGeometry, TorusGeometry, Vector2,
} from '../../vendor/three.js';
import { rondFlou } from './textures.js';

// [côté, distance] : la première est la plus proche du joueur
const PLACES = [[-1, -3.6], [1, -5.6], [-1, -8.6], [1, -12], [-1, -16], [1, -20.5]];
export const DISTANCES = PLACES.map((p) => p[1]);

const formeFlamme = {
  vertexShader: `varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `varying vec2 vUv; uniform float temps; uniform float force; uniform float graine;
    void main() {
      vec2 p = vUv * 2.0 - 1.0;
      float h = vUv.y;
      p.x += sin(h * 5.0 - temps * 7.0 + graine) * 0.13 * h + sin(temps * 2.3 + graine * 3.0) * 0.16 * h * h;
      float large = 0.42 * sqrt(max(h, 0.0)) * pow(max(1.0 - h, 0.0), 0.8) * 1.9 * force;
      float d = abs(p.x) / max(large, 0.001);
      float corps = (1.0 - smoothstep(0.25, 1.0, d)) * smoothstep(0.0, 0.08, h);
      vec3 c = mix(vec3(1.0, 0.36, 0.06), vec3(1.0, 0.86, 0.5), 1.0 - smoothstep(0.1, 0.9, d));
      c = mix(vec3(0.2, 0.35, 1.0), c, smoothstep(0.02, 0.24, h));
      gl_FragColor = vec4(c * 2.1, corps * step(0.02, force));
    }`,
};

export function creerBougies(scene) {
  const fer = new MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.4, metalness: 0.75 });
  const flou = rondFlou();

  return PLACES.map(([cote, z], i) => {
    const g = new Group();
    g.position.set(cote * 1.62, 0, z);

    // le pied en fer, tourné comme sur un tour
    const profil = [[0.26, 0], [0.24, 0.05], [0.07, 0.11], [0.035, 0.2], [0.03, 0.6], [0.065, 0.66], [0.03, 0.72], [0.028, 1.12], [0.06, 1.17], [0.17, 1.22], [0.17, 1.25], [0, 1.25]];
    const pied = new Mesh(new LatheGeometry(profil.map((p) => new Vector2(p[0], p[1])), 24), fer);
    pied.castShadow = true;
    const anneau = new Mesh(new TorusGeometry(0.1, 0.014, 8, 24), fer);
    anneau.position.y = 0.92;

    const matiereCire = new MeshStandardMaterial({ color: 0xe8d9b8, roughness: 0.55, emissive: 0xff8a3a, emissiveIntensity: 0.25 });
    const haut = 0.42 + (i % 3) * 0.08;
    const cire = new Mesh(new CylinderGeometry(0.075, 0.085, haut, 20), matiereCire);
    cire.position.y = 1.25 + haut / 2;
    g.add(pied, anneau, cire);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + i, long = 0.08 + ((k * 7 + i * 3) % 5) * 0.05;
      const goutte = new Mesh(new CylinderGeometry(0.014, 0.02, long, 8), matiereCire);
      goutte.position.set(Math.cos(a) * 0.08, 1.25 + haut - long / 2, Math.sin(a) * 0.08);
      const bout = new Mesh(new SphereGeometry(0.021, 8, 6), matiereCire);
      bout.position.copy(goutte.position);
      bout.position.y -= long / 2;
      g.add(goutte, bout);
    }
    const meche = new Mesh(new CylinderGeometry(0.006, 0.006, 0.06), new MeshStandardMaterial({ color: 0x120a06 }));
    const sommet = 1.25 + haut;
    meche.position.y = sommet + 0.03;
    g.add(meche);

    const matiereFlamme = new ShaderMaterial({
      ...formeFlamme, transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { temps: { value: 0 }, force: { value: 1 }, graine: { value: i * 2.1 } },
    });
    const flamme = new Mesh(new PlaneGeometry(0.3, 0.46), matiereFlamme);
    flamme.position.y = sommet + 0.25;
    const halo = new Sprite(new SpriteMaterial({ map: flou, color: 0xff8a35, transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false }));
    halo.position.y = sommet + 0.16;
    halo.scale.setScalar(1.7);
    const lumiere = new PointLight(0xff9145, 0, 12, 1.7);
    lumiere.position.set(-cote * 0.12, sommet + 0.25, 0.1);
    g.add(flamme, halo, lumiere);

    // la fumée quand elle s'éteint
    const fumee = Array.from({ length: 5 }, () => {
      const s = new Sprite(new SpriteMaterial({ map: flou, color: 0xb9b4c4, transparent: true, opacity: 0, depthWrite: false }));
      g.add(s);
      return s;
    });

    scene.add(g);
    return {
      groupe: g, allumee: true, force: 1, fume: 9,

      eteindre() {
        if (!this.allumee) return;
        this.allumee = false;
        this.fume = 0;
      },
      allumer() { this.allumee = true; },

      // "calme" va de 1 (tout va bien) à 0 (les flammes paniquent)
      animer(temps, dt, calme) {
        const but = this.allumee ? 1 : 0;
        this.force += (but - this.force) * Math.min(1, dt * (this.allumee ? 5 : 11));
        const peur = 1 - calme;
        const tremble = 0.9 + Math.sin(temps * 9 + i * 4) * 0.05 + Math.sin(temps * 23 + i) * (0.03 + peur * 0.13) + Math.sin(temps * 4.1 + i * 2) * 0.04;
        matiereFlamme.uniforms.temps.value = temps * (1 + peur * 0.9);
        matiereFlamme.uniforms.force.value = this.force * tremble;
        flamme.scale.y = 0.6 + this.force * 0.4 * tremble;
        flamme.visible = this.force > 0.03;
        halo.material.opacity = 0.26 * this.force * tremble;
        lumiere.intensity = 15 * this.force * tremble;
        matiereCire.emissiveIntensity = 0.3 * this.force;

        this.fume += dt;
        fumee.forEach((s, k) => {
          const age = this.fume - k * 0.28;
          const vie = age / 3.2;
          s.visible = age > 0 && vie < 1;
          if (!s.visible) return;
          s.position.set(Math.sin(age * 1.7 + k) * 0.1 * age, sommet + 0.1 + age * 0.42, 0);
          s.scale.setScalar(0.12 + age * 0.26);
          s.material.opacity = 0.34 * (1 - vie) * Math.min(1, age * 4);
        });
      },
    };
  });
}
