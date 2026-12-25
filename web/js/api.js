// Les demandes au serveur Go. Une seule à la fois, pour ne pas mélanger les coups.
let attente = Promise.resolve();

async function demander(methode, adresse, donnees) {
  let reponse;
  try {
    reponse = await fetch('/api/' + adresse, {
      method: methode,
      headers: { 'Content-Type': 'application/json' },
      body: methode === 'POST' ? JSON.stringify(donnees || {}) : undefined,
    });
  } catch {
    throw new Error('Le manoir ne répond plus. Le programme Go tourne encore ?');
  }
  const resultat = await reponse.json().catch(() => ({ erreur: 'Réponse illisible.' }));
  if (!reponse.ok) throw new Error(phrase(resultat.erreur || 'Ça n\'a pas marché.'));
  return resultat;
}

const phrase = (t) => t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.');

export const lireEtat = () => demander('GET', 'etat');

export function envoyer(adresse, donnees) {
  const suite = attente.then(() => demander('POST', adresse, donnees));
  attente = suite.catch(() => {});
  return suite;
}
