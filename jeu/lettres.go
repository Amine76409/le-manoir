package jeu

import (
	"errors"
	"strings"
)

// Les lettres avec accent et leur lettre simple
var sansAccent = map[rune]rune{
	'à': 'a', 'â': 'a', 'ä': 'a', 'á': 'a', 'ã': 'a',
	'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
	'î': 'i', 'ï': 'i', 'í': 'i', 'ì': 'i',
	'ô': 'o', 'ö': 'o', 'ó': 'o', 'ò': 'o', 'õ': 'o',
	'ù': 'u', 'û': 'u', 'ü': 'u', 'ú': 'u',
	'ç': 'c', 'ñ': 'n', 'ÿ': 'y',
}

// lettreSimple enlève la majuscule et l'accent : 'É' devient 'e'
func lettreSimple(c rune) rune {
	c = []rune(strings.ToLower(string(c)))[0]
	if simple, ok := sansAccent[c]; ok {
		return simple
	}
	return c
}

func estLettre(c rune) bool {
	return c >= 'a' && c <= 'z'
}

// Simplifier garde seulement les lettres simples : "Pare-Feu" devient "parefeu"
func Simplifier(texte string) string {
	texte = strings.ReplaceAll(strings.ToLower(texte), "œ", "oe")
	resultat := ""
	for _, c := range texte {
		if c = lettreSimple(c); estLettre(c) {
			resultat += string(c)
		}
	}
	return resultat
}

// NombreLettres compte les lettres à trouver (sans les tirets ni les espaces)
func NombreLettres(mot string) int {
	return len(Simplifier(mot))
}

// MotDuelValide vérifie le mot secret écrit par un ami
func MotDuelValide(mot string) string {
	for _, c := range mot {
		if !estLettre(lettreSimple(c)) && c != '-' && c != ' ' && c != '\'' {
			return "Seulement des lettres, des espaces et des tirets."
		}
	}
	taille := NombreLettres(mot)
	if taille < 3 || taille > 18 {
		return "Le mot doit avoir entre 3 et 18 lettres."
	}
	return ""
}

// erreurMot fabrique l'erreur montrée à l'ami qui écrit le mot
func erreurMot(message string) error {
	return errors.New(message)
}

// nettoyer enlève les espaces en trop et coupe les textes trop longs
func nettoyer(texte string, max int) string {
	lettres := []rune(strings.Join(strings.Fields(texte), " "))
	if len(lettres) > max {
		lettres = lettres[:max]
	}
	return string(lettres)
}
