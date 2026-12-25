// Fabrique un élément HTML. Les textes passent par textContent : pas de HTML caché possible.
export function creer(nom, { classe, texte, html, ...reste } = {}, ...enfants) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  if (html) e.innerHTML = html; // seulement pour nos propres icônes
  for (const [cle, valeur] of Object.entries(reste)) {
    if (cle.startsWith('on')) e.addEventListener(cle.slice(2), valeur);
    else if (valeur === true) e.setAttribute(cle, '');
    else if (valeur !== false && valeur != null) e.setAttribute(cle, valeur);
  }
  e.append(...enfants.filter((x) => x != null && x !== false));
  return e;
}

export const $ = (s) => document.querySelector(s);
export const nombre = (n) => n.toLocaleString('fr-FR');
export const pluriel = (n, mot) => `${nombre(n)} ${mot}${n > 1 ? 's' : ''}`;

export const MODES = { nuit: 'Une nuit', ascension: "L'ascension", jour: 'Mot du jour', duel: 'Duel' };
export const NIVEAUX = {
  facile: ['Facile', "L'indice est offert. Moitié des points."],
  normal: ['Normal', "Six bougies. L'indice en coûte une."],
  cauchemar: ['Cauchemar', 'Quatre bougies. Si tu traînes, le vent en souffle une. Points doublés.'],
};
