package stockage

import (
	"errors"
	"os"
	"path/filepath"
	"testing"

	"manoir/jeu"
)

func TestSauvegardeEtReprise(t *testing.T) {
	fichier := filepath.Join(t.TempDir(), "sous", "m.json")
	c, err := Ouvrir(fichier)
	if err != nil {
		t.Fatal(err)
	}
	err = c.Avec("a", func(j *Joueur) error {
		j.Pseudo = "Amine"
		j.Partie, err = jeu.Nouvelle(jeu.Reglages{Mode: jeu.ModeDuel, Mot: "chat"}, nil)
		j.Partie.JouerLettre("z")
		return err
	})
	if err != nil {
		t.Fatal(err)
	}

	// on ferme le jeu, puis on le relance
	c, err = Ouvrir(fichier)
	if err != nil {
		t.Fatal(err)
	}
	c.Avec("a", func(j *Joueur) error {
		if j.Pseudo != "Amine" || j.Partie == nil || j.Partie.Bougies != 5 || j.Partie.Mot.Texte != "chat" {
			t.Errorf("la partie n'est pas revenue : %+v", j)
		}
		return nil
	})
}

func TestFichierAbime(t *testing.T) {
	fichier := filepath.Join(t.TempDir(), "m.json")
	os.WriteFile(fichier, []byte("{pas du json"), 0o600)
	c, err := Ouvrir(fichier)
	if err != nil || c == nil {
		t.Fatal("un fichier abîmé ne doit pas bloquer le jeu")
	}
	if _, err := os.Stat(fichier + ".abime"); err != nil {
		t.Error("il faut garder l'ancien fichier")
	}
}

func TestScoresTries(t *testing.T) {
	c, _ := Ouvrir(filepath.Join(t.TempDir(), "m.json"))
	for _, n := range []int{50, 300, 120} {
		c.AjouterScore(Score{Points: n})
	}
	s := c.Scores(2)
	if len(s) != 2 || s[0].Points != 300 || s[1].Points != 120 {
		t.Errorf("mauvais ordre : %+v", s)
	}
}

func TestErreurNEnregistrePas(t *testing.T) {
	fichier := filepath.Join(t.TempDir(), "m.json")
	c, _ := Ouvrir(fichier)
	c.Avec("a", func(j *Joueur) error { return errors.New("non") })
	if _, err := os.Stat(fichier); err == nil {
		t.Error("rien ne doit être écrit après une erreur")
	}
}
