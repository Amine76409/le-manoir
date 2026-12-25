// Les petits dessins de l'interface, en SVG.
const svg = (dedans, vue = '0 0 48 48') => `<svg viewBox="${vue}" aria-hidden="true">${dedans}</svg>`;

export const bougie = svg(`
  <path class="flamme" d="M12 1c5 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-5 6-12z"/>
  <path class="coeur" d="M12 8c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z"/>
  <path class="fumee" d="M12 18c-4-5 3-7 0-12"/>
  <path class="cire" d="M7 23c0-2 10-2 10 0v23H7z"/><path class="goutte" d="M7 24v9a1.500 1.500 0 0 0 3 0v-5M17 24v5"/>`, '0 0 24 48');

export const OBJETS = {
  allumettes: { nom: 'Allumettes', texte: 'Rallume une bougie.', dessin: svg('<rect x="6" y="20" width="26" height="20" rx="2"/><path d="M6 27h26M12 20V9M19 20V7M26 20v-9"/><circle cx="12" cy="8" r="2.500"/><circle cx="19" cy="6" r="2.500"/><path d="M38 40V20"/><path class="plein" d="M38 6c4 5 5 7 5 9a5 5 0 0 1-10 0c0-2 2-4 5-9z"/>') },
  miroir: { nom: 'Miroir', texte: 'Montre une lettre cachée.', dessin: svg('<ellipse cx="24" cy="18" rx="13" ry="15"/><ellipse cx="24" cy="18" rx="9" ry="11"/><path d="M24 33v11M18 44h12M19 15l6-6M20 22l9-9"/>') },
  sel: { nom: 'Cercle de sel', texte: 'Ta prochaine erreur ne compte pas.', dessin: svg('<path d="M17 12h14l3 28H14z"/><path d="M18 12c0-9 12-9 12 0"/><circle class="plein" cx="21" cy="7" r="1"/><circle class="plein" cx="24" cy="6" r="1"/><circle class="plein" cx="27" cy="7" r="1"/><path d="M16 24h16"/><path class="plein" d="M15 30h18l1 10H14z"/>') },
  cloche: { nom: 'Cloche', texte: 'Fait sonner toutes les voyelles du mot.', dessin: svg('<path d="M10 36c5-4 4-9 5-15 1-7 5-10 9-10s8 3 9 10c1 6 0 11 5 15z"/><path d="M24 11V6"/><path class="plein" d="M20 38a4 4 0 0 0 8 0z"/><path d="M5 17c0-4 2-8 5-10M43 17c0-4-2-8-5-10"/>') },
  corbeau: { nom: 'Corbeau', texte: 'Emporte quatre mauvaises lettres.', dessin: svg('<path class="plein" d="M5 17l9-5c3-5 11-5 14 1 3 7 8 11 16 16-6 1-10 1-14 0l5 8c-7 0-14-2-18-9-3-4-3-8-4-10z"/><path d="M22 35l-2 8M27 36v7"/>') },
  journal: { nom: 'Vieux journal', texte: "Donne l'indice sans payer.", dessin: svg('<path d="M9 7h26a4 4 0 0 1 4 4v30H13a4 4 0 0 1-4-4z"/><path d="M15 7v34M21 16h12M21 23h12M21 30h7"/>') },
};

export const croix = svg('<path d="M13 13l22 22M35 13L13 35"/>');
export const plume = svg('<path d="M41 6C24 7 13 17 11 32l-4 10M11 32c14 1 25-6 30-26M11 32l17-16"/>');
export const roue = svg('<circle cx="24" cy="24" r="6"/><path d="M24 6v7M24 35v7M6 24h7M35 24h7M11 11l5 5M32 32l5 5M37 11l-5 5M16 32l-5 5"/>');
export const coupe = svg('<path d="M14 8h20v11a10 10 0 0 1-20 0zM14 12H7c0 8 3 11 8 11M34 12h7c0 8-3 11-8 11M24 29v8M16 41h16"/>');
