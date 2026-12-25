// Toutes les images du manoir sont peintes ici avec un canvas : aucun fichier image.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from '../../vendor/three.js';

// un hasard qui donne toujours la même suite, pour que le manoir ne change pas
export function hasardFixe(graine) {
  let n = graine >>> 0;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toile(largeur, hauteur, dessin, repete) {
  const c = document.createElement('canvas');
  c.width = largeur;
  c.height = hauteur;
  dessin(c.getContext('2d'), largeur, hauteur);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (repete) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(repete[0], repete[1]);
  }
  return t;
}

// des taches et des traces, pour vieillir une surface
function salir(g, l, h, r, nombre, force) {
  for (let i = 0; i < nombre; i++) {
    const x = r() * l, y = r() * h, t = 20 + r() * 120;
    const d = g.createRadialGradient(x, y, 0, x, y, t);
    d.addColorStop(0, `rgba(0,0,0,${force * r()})`);
    d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d;
    g.fillRect(x - t, y - t, t * 2, t * 2);
  }
}

// un motif de papier peint ancien, dessiné à gauche puis en miroir
function motif(g, x, y, k) {
  for (const cote of [-1, 1]) {
    g.save();
    g.translate(x, y);
    g.scale(cote * k, k);
    g.beginPath();
    g.moveTo(0, -92);
    g.bezierCurveTo(30, -70, 34, -40, 6, -22);
    g.bezierCurveTo(40, -30, 62, -8, 44, 20);
    g.bezierCurveTo(36, 34, 18, 26, 22, 12);
    g.bezierCurveTo(24, 4, 34, 6, 32, 14);
    g.bezierCurveTo(44, 0, 22, -14, 6, 2);
    g.bezierCurveTo(30, 34, 24, 62, 0, 92);
    g.closePath();
    g.fill();
    g.beginPath();
    g.ellipse(50, -44, 7, 15, 0.7, 0, 7);
    g.ellipse(40, 58, 6, 14, -0.7, 0, 7);
    g.fill();
    g.restore();
  }
}

export function papierPeint() {
  const r = hasardFixe(7);
  return toile(512, 512, (g, l, h) => {
    g.fillStyle = '#3a2440';
    g.fillRect(0, 0, l, h);
    for (let x = 0; x < l; x += 4) {
      g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.1})`;
      g.fillRect(x, 0, 2, h);
    }
    g.fillStyle = 'rgba(190,146,96,0.42)';
    motif(g, 128, 128, 1.05);
    motif(g, 384, 384, 1.05);
    g.fillStyle = 'rgba(150,100,120,0.35)';
    motif(g, 384, 128, 0.6);
    motif(g, 128, 384, 0.6);
    salir(g, l, h, r, 26, 0.5);
  }, [15, 2]);
}

export function boiserie() {
  const r = hasardFixe(21);
  return toile(512, 256, (g, l, h) => {
    g.fillStyle = '#2f1a12';
    g.fillRect(0, 0, l, h);
    veines(g, 0, 0, l, h, r, 60);
    for (const x of [22, 278]) {
      g.strokeStyle = 'rgba(0,0,0,0.75)';
      g.lineWidth = 7;
      g.strokeRect(x, 36, 212, 176);
      g.strokeStyle = 'rgba(196,130,80,0.35)';
      g.lineWidth = 3;
      g.strokeRect(x + 6, 42, 200, 164);
    }
    g.fillStyle = 'rgba(210,150,90,0.35)';
    g.fillRect(0, 0, l, 7);
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(0, 9, l, 8);
    g.fillRect(0, h - 24, l, 24);
  }, [11, 1]);
}

function veines(g, x, y, l, h, r, nombre) {
  for (let i = 0; i < nombre; i++) {
    g.strokeStyle = r() > 0.5 ? `rgba(0,0,0,${r() * 0.3})` : `rgba(180,110,70,${r() * 0.16})`;
    g.lineWidth = 1 + r() * 2;
    const a = y + r() * h;
    g.beginPath();
    g.moveTo(x, a);
    g.bezierCurveTo(x + l * 0.3, a + r() * 14 - 7, x + l * 0.6, a + r() * 14 - 7, x + l, a + r() * 6 - 3);
    g.stroke();
  }
}

export function parquet() {
  const r = hasardFixe(3);
  return toile(1024, 1024, (g, l, h) => {
    const large = 128;
    for (let x = 0; x < l; x += large) {
      let y = -r() * 400;
      while (y < h) {
        const long = 300 + r() * 380;
        const c = 30 + r() * 20;
        g.fillStyle = `rgb(${c + 24},${c + 2},${c - 10})`;
        g.fillRect(x, y, large, long);
        g.save();
        g.beginPath();
        g.rect(x, y, large, long);
        g.clip();
        g.translate(x, y);
        g.rotate(Math.PI / 2);
        veines(g, 0, -large, long, large, r, 16);
        g.restore();
        g.fillStyle = 'rgba(0,0,0,0.85)';
        g.fillRect(x, y, large, 4);
        g.fillRect(x, y, 4, long);
        y += long;
      }
    }
    salir(g, l, h, r, 20, 0.45);
  }, [1.2, 7]);
}

export function tapis() {
  const r = hasardFixe(11);
  return toile(256, 512, (g, l, h) => {
    g.fillStyle = '#5c0f1b';
    g.fillRect(0, 0, l, h);
    g.fillStyle = '#b07a35';
    g.fillRect(14, 0, 6, h);
    g.fillRect(l - 20, 0, 6, h);
    g.fillStyle = '#2a0810';
    g.fillRect(26, 0, 10, h);
    g.fillRect(l - 36, 0, 10, h);
    g.fillStyle = 'rgba(190,130,60,0.55)';
    motif(g, l / 2, 128, 0.8);
    motif(g, l / 2, 384, 0.8);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.28})`;
      g.fillRect(r() * l, r() * h, 2, 2);
    }
  }, [1, 9]);
}
