package jeu

import (
	_ "embed"
	"math/rand/v2"
	"slices"
	"strings"
)

//go:embed mots.txt
var texteMots string

// Mot : un mot à trouver, avec son indice
type Mot struct {
	Texte     string `json:"texte"` // avec les accents : "fantôme"
	Indice    string `json:"indice"`
	Categorie string `json:"categorie"`
}

// Tous les mots du jeu, lus une seule fois au démarrage
var tousLesMots = lireMots(texteMots)

// les tests remplacent le hasard
var hasard = rand.IntN

// lireMots transforme le texte du fichier en liste de mots
func lireMots(texte string) []Mot {
	var liste []Mot
	categorie := ""
	for _, ligne := range strings.Split(texte, "\n") {
		ligne = strings.TrimSpace(ligne)
		if ligne == "" || strings.HasPrefix(ligne, "#") {
			continue
		}
		if strings.HasPrefix(ligne, "[") {
			categorie = strings.Trim(ligne, "[]")
			continue
		}
		mot, indice, ok := strings.Cut(ligne, "|")
		if ok {
			liste = append(liste, Mot{strings.TrimSpace(mot), strings.TrimSpace(indice), categorie})
		}
	}
	return liste
}

// Categories donne les noms des catégories, dans l'ordre du fichier
func Categories() []string {
	var liste []string
	for _, m := range tousLesMots {
		if !slices.Contains(liste, m.Categorie) {
			liste = append(liste, m.Categorie)
		}
	}
	return liste
}

// choisirMot tire un mot au hasard. Il évite les mots déjà vus,
// et respecte la taille demandée si c'est possible.
func choisirMot(categorie string, min, max int, vus []string) Mot {
	var bons, permis []Mot
	for _, m := range tousLesMots {
		if categorie != "" && m.Categorie != categorie {
			continue
		}
		permis = append(permis, m)
		taille := NombreLettres(m.Texte)
		if taille >= min && taille <= max && !slices.Contains(vus, m.Texte) {
			bons = append(bons, m)
		}
	}
	if len(bons) == 0 {
		bons = permis
	}
	if len(bons) == 0 {
		bons = tousLesMots
	}
	return bons[hasard(len(bons))]
}

// MotDuJour donne le même mot à tout le monde pour une date comme "2026-12-25"
func MotDuJour(date string) Mot {
	// on mélange les caractères de la date pour obtenir un grand nombre (hachage FNV)
	nombre := uint64(14695981039346656037)
	for _, c := range []byte("manoir" + date) {
		nombre ^= uint64(c)
		nombre *= 1099511628211
	}
	nombre ^= nombre >> 32
	return tousLesMots[nombre%uint64(len(tousLesMots))]
}
