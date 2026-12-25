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

export function papierPeint(fond = '#3a2440', dore = 'rgba(190,146,96,0.42)') {
  const r = hasardFixe(7);
  return toile(512, 512, (g, l, h) => {
    g.fillStyle = fond;
    g.fillRect(0, 0, l, h);
    for (let x = 0; x < l; x += 4) {
      g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.1})`;
      g.fillRect(x, 0, 2, h);
    }
    g.fillStyle = dore;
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

export function tapis(fond = '#5c0f1b', bord = '#2a0810') {
  const r = hasardFixe(11);
  return toile(256, 512, (g, l, h) => {
    g.fillStyle = fond;
    g.fillRect(0, 0, l, h);
    g.fillStyle = '#b07a35';
    g.fillRect(14, 0, 6, h);
    g.fillRect(l - 20, 0, 6, h);
    g.fillStyle = bord;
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

// Un portrait. "maudit" : les yeux sont vides et le visage coule.
export function portrait(graine, maudit) {
  const r = hasardFixe(graine);
  return toile(256, 340, (g, l, h) => {
    const fond = g.createRadialGradient(128, 140, 20, 128, 170, 230);
    fond.addColorStop(0, ['#5a4a35', '#3c4a44', '#54392f', '#40405a'][graine % 4]);
    fond.addColorStop(1, '#0d0a0a');
    g.fillStyle = fond;
    g.fillRect(0, 0, l, h);

    const peau = ['#c9a582', '#b8926f', '#d3b394'][graine % 3];
    const dame = graine % 2 === 0;
    g.fillStyle = ['#1c1416', '#221c2c', '#2c1512'][graine % 3];
    g.beginPath();
    g.moveTo(10, 340);
    g.quadraticCurveTo(28, 230, 104, 218);
    g.lineTo(152, 218);
    g.quadraticCurveTo(228, 230, 246, 340);
    g.fill();
    g.fillStyle = peau;
    g.fillRect(108, 185, 40, 42);
    g.fillStyle = dame ? '#2b1a14' : '#3a3230';
    g.beginPath();
    g.ellipse(128, dame ? 128 : 112, dame ? 66 : 53, dame ? 78 : 58, 0, 0, 7);
    g.fill();
    g.fillStyle = peau;
    g.beginPath();
    g.ellipse(128, 138, 43, 60, 0, 0, 7);
    g.fill();
    g.fillStyle = '#e8dcc4';
    g.beginPath();
    g.moveTo(102, 222);
    g.lineTo(128, 262);
    g.lineTo(154, 222);
    g.fill();

    const ombre = g.createLinearGradient(80, 0, 180, 0);
    ombre.addColorStop(0, 'rgba(0,0,0,0)');
    ombre.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = ombre;
    g.fillRect(84, 70, 90, 150);

    for (const x of [110, 146]) {
      if (maudit) {
        g.fillStyle = '#050303';
        g.beginPath();
        g.ellipse(x, 132, 12, 15, 0, 0, 7);
        g.fill();
        for (let i = 0; i < 4; i++) g.fillRect(x - 8 + i * 5, 138, 2.5, 30 + r() * 80);
        g.fillStyle = '#ff5a3c';
        g.fillRect(x - 1.5, 131, 3, 3);
      } else {
        g.fillStyle = '#efe6d6';
        g.beginPath();
        g.ellipse(x, 132, 9, 5, 0, 0, 7);
        g.fill();
        g.fillStyle = '#1b1210';
        g.beginPath();
        g.arc(x, 132, 4, 0, 7);
        g.fill();
        g.fillRect(x - 11, 119, 22, 3);
      }
    }
    g.fillStyle = 'rgba(90,40,30,0.7)';
    g.fillRect(126, 138, 4, 22);
    if (maudit) {
      g.fillStyle = '#080404';
      g.beginPath();
      g.ellipse(128, 178, 15, 24, 0, 0, 7);
      g.fill();
    } else {
      g.fillStyle = '#7c3f38';
      g.fillRect(114, 174, 28, 5);
      if (!dame) {
        g.fillStyle = '#3a3230';
        g.beginPath();
        g.ellipse(128, 168, 22, 6, 0, 0, 7);
        g.fill();
      }
    }
    // les craquelures du vernis
    g.lineWidth = 0.7;
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(0,0,0,${r() * 0.45})`;
      let x = r() * l, y = r() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) g.lineTo((x += r() * 26 - 13), (y += r() * 26 - 13));
      g.stroke();
    }
  });
}

// Le masque de la créature : porcelaine fendue, orbites noires, dents trop nombreuses
export function masque() {
  const r = hasardFixe(66);
  return toile(512, 640, (g, l, h) => {
    const p = g.createRadialGradient(250, 240, 30, 256, 320, 360);
    p.addColorStop(0, '#e9dfcb');
    p.addColorStop(0.55, '#b7a890');
    p.addColorStop(1, '#4b4038');
    g.fillStyle = p;
    g.beginPath();
    g.moveTo(256, 14);
    g.bezierCurveTo(430, 14, 492, 170, 462, 330);
    g.bezierCurveTo(440, 470, 350, 610, 256, 630);
    g.bezierCurveTo(162, 610, 72, 470, 50, 330);
    g.bezierCurveTo(20, 170, 82, 14, 256, 14);
    g.fill();
    g.globalCompositeOperation = 'source-atop';
    salir(g, l, h, r, 24, 0.55);

    g.fillStyle = '#030204';
    for (const c of [-1, 1]) {
      g.save();
      g.translate(256 + c * 96, 252);
      g.scale(c, 1);
      g.beginPath();
      g.moveTo(-62, 22);
      g.bezierCurveTo(-50, -62, 50, -84, 78, -34);
      g.bezierCurveTo(84, 30, 20, 72, -30, 58);
      g.closePath();
      g.fill();
      g.restore();
    }
    g.beginPath();
    g.moveTo(256, 318);
    g.lineTo(230, 378);
    g.lineTo(248, 372);
    g.lineTo(264, 372);
    g.lineTo(282, 378);
    g.fill();

    // le sourire
    g.beginPath();
    g.moveTo(98, 398);
    g.quadraticCurveTo(256, 508, 414, 398);
    g.quadraticCurveTo(372, 566, 256, 574);
    g.quadraticCurveTo(140, 566, 98, 398);
    g.fill();
    g.fillStyle = '#d8c9a4';
    for (let i = 0; i < 15; i++) {
      const u = i / 14, x = 116 + u * 280, creux = Math.sin(u * Math.PI);
      const haut = 404 + creux * 50, bas = 412 + creux * 150, long = 14 + creux * 38 * (0.7 + r() * 0.5);
      g.beginPath();
      g.moveTo(x - 9, haut);
      g.lineTo(x + 9, haut);
      g.lineTo(x + r() * 6 - 3, haut + long);
      g.fill();
      g.beginPath();
      g.moveTo(x - 7, bas);
      g.lineTo(x + 11, bas);
      g.lineTo(x + 2 + r() * 6 - 3, bas - long * 0.8);
      g.fill();
    }
    g.strokeStyle = 'rgba(20,10,8,0.85)';
    for (const [x0, y0] of [[300, 20], [120, 330], [400, 330], [250, 600]]) {
      let x = x0, y = y0;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) g.lineTo((x += r() * 40 - 20), (y += (y0 < 300 ? 1 : -1) * r() * 26));
      g.stroke();
    }
  });
}

// La grande fenêtre du fond : une lune dans les nuages
export function vitrail() {
  const r = hasardFixe(5);
  return toile(512, 768, (g, l, h) => {
    const ciel = g.createLinearGradient(0, 0, 0, h);
    ciel.addColorStop(0, '#131c3c');
    ciel.addColorStop(0.6, '#3a5590');
    ciel.addColorStop(1, '#7d9bc8');
    g.fillStyle = ciel;
    g.fillRect(0, 0, l, h);
    const halo = g.createRadialGradient(330, 210, 40, 330, 210, 270);
    halo.addColorStop(0, 'rgba(225,235,255,0.95)');
    halo.addColorStop(0.25, 'rgba(170,195,245,0.5)');
    halo.addColorStop(1, 'rgba(120,150,220,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, l, h);
    g.fillStyle = '#f3f6ff';
    g.beginPath();
    g.arc(330, 210, 62, 0, 7);
    g.fill();
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(16,22,48,${0.1 + r() * 0.2})`;
      g.beginPath();
      g.ellipse(r() * l, 130 + r() * 380, 60 + r() * 130, 9 + r() * 20, 0, 0, 7);
      g.fill();
    }
    // des arbres morts en bas
    g.strokeStyle = '#070912';
    const branche = (x, y, a, t, n) => {
      if (!n) return;
      const x2 = x + Math.cos(a) * t, y2 = y + Math.sin(a) * t;
      g.lineWidth = n * 1.7;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
      branche(x2, y2, a - 0.25 - r() * 0.4, t * 0.76, n - 1);
      branche(x2, y2, a + 0.25 + r() * 0.4, t * 0.76, n - 1);
    };
    branche(70, h, -1.5, 130, 7);
    branche(450, h, -1.7, 105, 7);
  });
}

// un rond flou : halo, fumée et poussière
export function rondFlou() {
  return toile(128, 128, (g) => {
    const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, 'rgba(255,255,255,1)');
    d.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    d.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 128, 128);
  });
}

// une toile d'araignée pour les coins
export function toileAraignee() {
  return toile(256, 256, (g) => {
    g.strokeStyle = 'rgba(220,220,230,0.4)';
    g.lineWidth = 1.2;
    const rayons = 8;
    for (let i = 0; i < rayons; i++) {
      const a = (i / (rayons - 1)) * (Math.PI / 2);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * 250, Math.sin(a) * 250);
      g.stroke();
    }
    for (let d = 34; d < 245; d += 26) {
      g.beginPath();
      for (let i = 0; i < rayons; i++) {
        const a = (i / (rayons - 1)) * (Math.PI / 2);
        const x = Math.cos(a) * d, y = Math.sin(a) * d;
        if (i) g.quadraticCurveTo(Math.cos(a - 0.11) * d * 0.88, Math.sin(a - 0.11) * d * 0.88, x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
    }
  });
}
