// Le rendu final : halo de lumière, bords sombres, grain et couleurs qui se séparent quand on a peur.
import { EffectComposer, OutputPass, RenderPass, ShaderPass, UnrealBloomPass, Vector2 } from '../../vendor/three.js';

const voile = {
  uniforms: { tDiffuse: { value: null }, temps: { value: 0 }, peur: { value: 0 }, aube: { value: 0 }, noir: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float temps; uniform float peur; uniform float aube; uniform float noir;
    float bruit(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + temps) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      vec2 d = c * dot(c, c) * (0.012 + peur * 0.05);
      vec3 i = vec3(texture2D(tDiffuse, vUv + d).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d).b);
      float bord = 1.0 - smoothstep(0.25, 0.95 - peur * 0.18, length(c * vec2(1.0, 0.9)));
      i *= mix(0.25, 1.0, mix(bord, 1.0, aube * 0.8));
      i += (bruit(vUv) - 0.5) * (0.007 + peur * 0.009);
      gl_FragColor = vec4(i * (1.0 - noir), 1.0);
    }`,
};

export function creerImage(rendu, scene, camera) {
  const chaine = new EffectComposer(rendu);
  chaine.addPass(new RenderPass(scene, camera));
  const halo = new UnrealBloomPass(new Vector2(256, 256), 0.5, 0.6, 0.95);
  chaine.addPass(halo);
  const passe = new ShaderPass(voile);
  chaine.addPass(passe);
  chaine.addPass(new OutputPass());
  return {
    reglages: passe.uniforms,
    halo,
    taille(l, h, ratio) {
      chaine.setPixelRatio(ratio);
      chaine.setSize(l, h);
    },
    dessiner() { chaine.render(); },
  };
}
