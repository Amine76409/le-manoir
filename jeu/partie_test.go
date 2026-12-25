package jeu

import (
	"errors"
	"testing"
)

// partieAvec commence une partie avec un mot choisi
func partieAvec(mot, difficulte string) *Partie {
	p, err := Nouvelle(Reglages{Mode: ModeDuel, Mot: mot, Indice: "un indice", Difficulte: difficulte}, nil)
	if err != nil {
		panic(err)
	}
	return p
}

func TestGagner(t *testing.T) {
	p := partieAvec("Éléphant", Normal)
	e, err := p.JouerLettre("e")
	if err != nil || e.Nombre != 2 || e.Points != 20 {
		t.Fatalf("E doit trouver les deux É : %+v %v", e, err)
	}
	for _, c := range "lphant" {
		e, err = p.JouerLettre(string(c))
		if err != nil {
			t.Fatal(err)
		}
	}
	if p.Statut != Victoire || e.Fin != Victoire || p.Bougies != 6 {
		t.Errorf("la partie doit être gagnée : %+v", p)
	}
	if _, err := p.JouerLettre("z"); !errors.Is(err, ErrFinie) {
		t.Error("on ne joue plus après la fin")
	}
}

func TestPerdre(t *testing.T) {
	p := partieAvec("chat", Normal)
	for i, c := range "zyxwvu" {
		e, err := p.JouerLettre(string(c))
		if err != nil || e.Type != "rate" || p.Bougies != 5-i {
			t.Fatalf("après %c : %+v, %d bougies", c, e, p.Bougies)
		}
	}
	if p.Statut != Defaite {
		t.Error("plus de bougie : c'est perdu")
	}
}

func TestLettresRefusees(t *testing.T) {
	p := partieAvec("chat", Normal)
	p.JouerLettre("c")
	for texte, attendue := range map[string]error{"c": ErrDejaJouee, "Ç": ErrDejaJouee, "": ErrLettre, "ab": ErrLettre, "7": ErrLettre, "-": ErrLettre} {
		if _, err := p.JouerLettre(texte); !errors.Is(err, attendue) {
			t.Errorf("JouerLettre(%q) : %v au lieu de %v", texte, err, attendue)
		}
	}
	if p.Bougies != 6 {
		t.Error("une lettre refusée ne coûte rien")
	}
}
