package jeu

import (
	"strings"
	"testing"
)

func TestListeDeMots(t *testing.T) {
	if len(tousLesMots) < 100 || len(Categories()) != 6 {
		t.Fatalf("il manque des mots : %d mots, %d catégories", len(tousLesMots), len(Categories()))
	}
	vus := map[string]bool{}
	for _, m := range tousLesMots {
		simple := Simplifier(m.Texte)
		if vus[simple] {
			t.Errorf("%q est écrit deux fois", m.Texte)
		}
		vus[simple] = true
		if m.Indice == "" || len(simple) < 3 {
			t.Errorf("%q : indice vide ou mot trop court", m.Texte)
		}
		// l'indice ne doit pas donner la réponse
		if strings.Contains(Simplifier(m.Indice), simple) && len(simple) > 4 {
			t.Errorf("l'indice de %q contient le mot", m.Texte)
		}
	}
}

func TestChaquePieceADesMots(t *testing.T) {
	for i, taille := range tailles {
		nombre := 0
		for _, m := range tousLesMots {
			if n := NombreLettres(m.Texte); n >= taille[0] && n <= taille[1] {
				nombre++
			}
		}
		if nombre < 10 {
			t.Errorf("%s : seulement %d mots", nomsPieces[i], nombre)
		}
	}
}

func TestChoisirMotEviteLesMotsVus(t *testing.T) {
	var vus []string
	for _, m := range tousLesMots {
		if m.Categorie == "Nature" && m.Texte != "loup" {
			vus = append(vus, m.Texte)
		}
	}
	for i := 0; i < 20; i++ {
		if m := choisirMot("Nature", 3, 20, vus); m.Texte != "loup" {
			t.Fatalf("mot déjà vu : %s", m.Texte)
		}
	}
	// catégorie inconnue : on donne quand même un mot
	if choisirMot("Rien", 3, 20, nil).Texte == "" {
		t.Error("il faut toujours un mot")
	}
}

func TestMotDuJour(t *testing.T) {
	if MotDuJour("2026-12-25") != MotDuJour("2026-12-25") {
		t.Error("le mot du jour doit être le même pour tous")
	}
	differents := map[string]bool{}
	for _, d := range []string{"01", "02", "03", "04", "05", "06", "07", "08", "09", "10"} {
		differents[MotDuJour("2027-01-"+d).Texte] = true
	}
	if len(differents) < 8 {
		t.Errorf("trop de jours avec le même mot : %d mots sur 10 jours", len(differents))
	}
}
