// Tous les sons sont fabriqués par le navigateur (Web Audio) : aucun fichier audio.

// La boîte à musique : chaque bonne lettre joue la note suivante
const AIR = [76, 72, 69, 72, 76, 77, 76, 71, 74, 71, 68, 71, 74, 76, 74, 72];
const frequence = (note) => 440 * 2 ** ((note - 69) / 12);

export class Son {
  constructor(volume, ambiance = 1) {
    this.volume = volume;
    this.ambiance = ambiance;
    this.note = 0;
    this.danger = 0;
  }

  // le navigateur veut un clic avant de jouer du son
  reveiller() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    this.ctx = new C();
    this.sortie = this.ctx.createGain();
    this.sortie.gain.value = this.volume;
    const limite = this.ctx.createDynamicsCompressor();
    this.sortie.connect(limite).connect(this.ctx.destination);
    // le vent et le cœur ont leur propre bouton
    this.fond = this.ctx.createGain();
    this.fond.gain.value = this.ambiance;
    this.fond.connect(this.sortie);

    // un écho de grande maison vide
    const duree = 2.6, taux = this.ctx.sampleRate;
    const reponse = this.ctx.createBuffer(2, duree * taux, taux);
    for (let c = 0; c < 2; c++) {
      const d = reponse.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
    this.echo = this.ctx.createConvolver();
    this.echo.buffer = reponse;
    const retour = this.ctx.createGain();
    retour.gain.value = 0.45;
    this.echo.connect(retour).connect(this.sortie);

    this.bruit = this.ctx.createBuffer(1, taux * 3, taux);
    const b = this.bruit.getChannelData(0);
    for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;

    this.vent();
    this.battre();
  }

  regler(volume, ambiance) {
    this.volume = volume;
    this.ambiance = ambiance;
    if (!this.ctx) return;
    this.sortie.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.05);
    this.fond.gain.setTargetAtTime(ambiance, this.ctx.currentTime, 0.05);
  }

  // une note simple qui monte vite et descend doucement
  ton({ f, f2, type = 'sine', force = 0.2, duree = 0.5, quand = 0, echo = true, attaque = 0.005 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + quand;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + duree);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(force, t + attaque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(this.sortie);
    if (echo) g.connect(this.echo);
    o.start(t);
    o.stop(t + duree + 0.05);
  }

  // du bruit filtré : vent, souffle, tonnerre, pas
  souffle({ f, f2, q = 1, force = 0.3, duree = 0.5, quand = 0, type = 'bandpass', attaque = 0.02 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + quand;
    const s = this.ctx.createBufferSource(), filtre = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.bruit;
    s.loop = true;
    filtre.type = type;
    filtre.Q.value = q;
    filtre.frequency.setValueAtTime(f, t);
    if (f2) filtre.frequency.exponentialRampToValueAtTime(f2, t + duree);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(force, t + attaque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(filtre).connect(g).connect(this.sortie);
    g.connect(this.echo);
    s.start(t, Math.random() * 2);
    s.stop(t + duree + 0.05);
  }

  // le vent qui tourne sans arrêt autour du manoir
  vent() {
    const s = this.ctx.createBufferSource(), filtre = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.bruit;
    s.loop = true;
    filtre.type = 'bandpass';
    filtre.frequency.value = 320;
    filtre.Q.value = 2.2;
    g.gain.value = 0.07;
    for (const [vitesse, taille, cible] of [[0.07, 170, filtre.frequency], [0.11, 0.035, g.gain]]) {
      const lent = this.ctx.createOscillator(), force = this.ctx.createGain();
      lent.frequency.value = vitesse;
      force.gain.value = taille;
      lent.connect(force).connect(cible);
      lent.start();
    }
    s.connect(filtre).connect(g).connect(this.fond);
    s.start();
  }

  // le cœur bat plus vite quand il reste peu de bougies
  battre() {
    clearTimeout(this.coeur);
    if (this.danger > 0.3 && !document.hidden) {
      const force = (0.15 + this.danger * 0.4) * Math.max(0.001, this.ambiance);
      this.ton({ f: 62, f2: 38, force, duree: 0.16, echo: false });
      this.ton({ f: 52, f2: 34, force: force * 0.7, duree: 0.18, quand: 0.2, echo: false });
    }
    this.coeur = setTimeout(() => this.battre(), 1150 - this.danger * 600);
  }

  boite(note, quand = 0, force = 0.16) {
    this.ton({ f: frequence(note), type: 'sine', force, duree: 1.5, quand });
    this.ton({ f: frequence(note + 12), type: 'triangle', force: force * 0.35, duree: 0.7, quand });
  }

  juste(nombre) {
    for (let i = 0; i < Math.min(nombre, 4); i++) this.boite(AIR[this.note++ % AIR.length], i * 0.13);
  }
  rate() {
    this.souffle({ f: 1800, f2: 300, force: 0.4, duree: 0.45 });
    this.ton({ f: 92, f2: 41, type: 'triangle', force: 0.45, duree: 1.1, quand: 0.1 });
    // le plancher craque
    for (let i = 0; i < 5; i++) this.souffle({ f: 500 + Math.random() * 700, q: 14, force: 0.28, duree: 0.05, quand: 0.55 + i * 0.06 + Math.random() * 0.04 });
  }
  protege() { [88, 92, 95].forEach((n, i) => this.boite(n, i * 0.07, 0.1)); }
  objet() { [69, 76, 81].forEach((n, i) => this.boite(n, i * 0.09, 0.12)); }
  papier() { this.souffle({ f: 3200, f2: 5200, force: 0.12, duree: 0.28 }); }
  touche() { this.souffle({ f: 2400, q: 4, force: 0.06, duree: 0.04 }); }
  porte() {
    for (let i = 0; i < 16; i++) this.ton({ f: 130 + i * 9 + Math.random() * 40, type: 'sawtooth', force: 0.022, duree: 0.09, quand: i * 0.06 });
    this.ton({ f: 74, f2: 40, type: 'triangle', force: 0.5, duree: 0.7, quand: 1.05 });
  }
  tonnerre() {
    this.souffle({ f: 900, f2: 60, type: 'lowpass', force: 0.5, duree: 3.2, quand: 0.35, attaque: 0.08 });
    this.souffle({ f: 200, f2: 50, type: 'lowpass', force: 0.55, duree: 4, quand: 0.9, attaque: 0.4 });
  }
  victoire() {
    [69, 73, 76, 81, 80, 76, 78, 81, 85, 88].forEach((n, i) => this.boite(n, i * 0.17, 0.17));
    [57, 61, 64].forEach((n) => this.ton({ f: frequence(n), type: 'triangle', force: 0.08, duree: 4, attaque: 0.8, quand: 0.4 }));
  }
  defaite(calme) {
    this.ton({ f: 70, f2: 28, type: 'triangle', force: 0.6, duree: 2.6 });
    if (calme) return;
    this.souffle({ f: 300, f2: 2600, force: 0.35, duree: 1.2, attaque: 0.9 });
    for (const [f, d] of [[620, 0], [663, 0.01], [941, 0.02]]) this.ton({ f, f2: f * 0.55, type: 'sawtooth', force: 0.11, duree: 1.3, quand: 1.15 + d });
  }
}
