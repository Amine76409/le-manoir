package jeu

import (
	"slices"
	"testing"
)

func TestTrophees(t *testing.T) {
	p := partieAvec("chat", Cauchemar)
	p.Bougies = 2
	p.ProposerMot("chat")
	var s Stats
	s.Compter(p)
	liste := NouveauxTrophees(p, s, nil)
	for _, code := range []string{"premiere", "parfait", "cauchemar"} {
		if !slices.Contains(liste, code) {
			t.Errorf("il manque le trophée %s : %v", code, liste)
		}
	}
	if len(NouveauxTrophees(p, s, liste)) != 0 {
		t.Error("un trophée ne se gagne qu'une fois")
	}
}
