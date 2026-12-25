package jeu

import (
	"encoding/json"
	"errors"
	"strings"
	"testing"
	"time"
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

func TestMotEntier(t *testing.T) {
	p := partieAvec("Pare-feu", Normal)
	if _, err := p.ProposerMot("chat"); !errors.Is(err, ErrTaille) || p.Bougies != 6 {
		t.Error("mauvaise taille : refusé sans perdre de bougie")
	}
	if e, _ := p.ProposerMot("bonjour"); e.Eteintes != 2 || p.Bougies != 4 {
		t.Error("un mauvais mot coûte 2 bougies")
	}
	if e, _ := p.ProposerMot("PAREFEU"); e.Fin != Victoire {
		t.Error("le bon mot doit gagner, même sans le tiret")
	}

	p = partieAvec("chat", Normal)
	p.Bougies = 1
	if _, err := p.ProposerMot("chat"); !errors.Is(err, ErrTropPeu) {
		t.Error("il faut 2 bougies pour proposer un mot")
	}
}

func TestIndice(t *testing.T) {
	p := partieAvec("chat", Normal)
	if p.VuePublique().Indice != "" {
		t.Error("l'indice est caché au début")
	}
	if _, err := p.LireIndice(); err != nil || p.Bougies != 5 || p.VuePublique().Indice == "" {
		t.Error("l'indice coûte une bougie")
	}
	if _, err := p.LireIndice(); !errors.Is(err, ErrDejaIndice) {
		t.Error("on ne paie pas deux fois")
	}
	if partieAvec("chat", Facile).VuePublique().Indice == "" {
		t.Error("en facile, l'indice est offert")
	}
}

func TestVentDuCauchemar(t *testing.T) {
	heure := time.Date(2026, 12, 25, 0, 0, 0, 0, time.UTC)
	maintenant = func() time.Time { return heure }
	defer func() { maintenant = time.Now }()

	p := partieAvec("chat", Cauchemar)
	if p.Bougies != 4 {
		t.Error("le cauchemar commence avec 4 bougies")
	}
	if _, err := p.Souffler(); !errors.Is(err, ErrPasEncore) {
		t.Error("trop tôt pour le vent")
	}
	heure = heure.Add(DelaiSouffle)
	if e, err := p.Souffler(); err != nil || e.Type != "vent" || p.Bougies != 3 {
		t.Error("le vent doit éteindre une bougie")
	}
	if _, err := p.Souffler(); !errors.Is(err, ErrPasEncore) {
		t.Error("le compte à rebours doit recommencer")
	}
	if _, err := partieAvec("chat", Normal).Souffler(); !errors.Is(err, ErrPasEncore) {
		t.Error("pas de vent en normal")
	}
}

// Le plus important : le mot ne doit jamais partir vers le navigateur
func TestLeMotResteSecret(t *testing.T) {
	p := partieAvec("Citrouille", Normal)
	p.JouerLettre("i")
	p.JouerLettre("z")
	texte, _ := json.Marshal(p.VuePublique())
	if strings.Contains(strings.ToLower(string(texte)), "citrouille") {
		t.Fatal("on peut lire le mot dans la réponse")
	}
	vues := 0
	for _, c := range p.VuePublique().Cases {
		if c.Lettre != "" {
			vues++
		}
	}
	if vues != 2 {
		t.Errorf("2 lettres visibles, pas %d", vues)
	}
	p.Abandonner()
	if p.VuePublique().Mot != "Citrouille" {
		t.Error("à la fin, on montre le mot")
	}
}
