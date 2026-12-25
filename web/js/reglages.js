// Les réglages restent dans le navigateur.
const calmeParDefaut = matchMedia('(prefers-reduced-motion: reduce)').matches;
const defaut = { volume: 0.7, ambiance: 1, calme: calmeParDefaut, qualite: 'auto' };

export function lireReglages() {
  try {
    return { ...defaut, ...JSON.parse(localStorage.getItem('manoir-reglages') || '{}') };
  } catch {
    return { ...defaut };
  }
}

export function garderReglages(r) {
  try {
    localStorage.setItem('manoir-reglages', JSON.stringify(r));
  } catch { /* pas grave : le jeu marche sans */ }
}
