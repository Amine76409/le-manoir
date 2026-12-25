package jeu

import (
	"errors"
	"testing"
)

func TestAscensionComplete(t *testing.T) {
	p, err := Nouvelle(Reglages{Mode: ModeAscension}, nil)
	if err != nil {
		t.Fatal(err)
	}
	for piece := 1; piece <= Pieces; piece++ {
		if p.Piece != piece {
			t.Fatalf("pièce %d au lieu de %d", p.Piece, piece)
		}
		taille := NombreLettres(p.Mot.Texte)
		if taille < tailles[piece-1][0] || taille > tailles[piece-1][1] {
			t.Errorf("pièce %d : %q n'a pas la bonne taille", piece, p.Mot.Texte)
		}
		p.ProposerMot(p.Mot.Texte)
		if piece == Pieces {
			break
		}
		if p.Statut != Choix || len(p.Offres) != 3 {
			t.Fatalf("il faut 3 objets à choisir : %+v", p.Offres)
		}
		if _, err := p.JouerLettre("a"); !errors.Is(err, ErrFinie) {
			t.Error("on ne joue pas pendant le choix")
		}
		if _, err := p.ChoisirObjet("épée"); !errors.Is(err, ErrPasObjet) {
			t.Error("on ne prend que les objets proposés")
		}
		p.ChoisirObjet(p.Offres[0])
	}
	if p.Statut != Victoire || len(p.Vus) != Pieces {
		t.Errorf("l'ascension doit être finie avec 7 mots : %s, %v", p.Statut, p.Vus)
	}
	if len(p.Objets) > maxObjets {
		t.Error("trop d'objets")
	}
}

func TestLesBougiesRestentEteintes(t *testing.T) {
	p, _ := Nouvelle(Reglages{Mode: ModeAscension}, nil)
	p.Bougies = 3
	p.ProposerMot(p.Mot.Texte)
	p.ChoisirObjet(p.Offres[0])
	if p.Bougies != 4 {
		t.Errorf("une seule bougie se rallume : %d", p.Bougies)
	}
}

func TestObjets(t *testing.T) {
	avec := func(objet string) *Partie {
		p := partieAvec("maison", Normal)
		p.Objets = []string{objet}
		return p
	}

	p := avec(Allumettes)
	if _, err := p.UtiliserObjet(Allumettes); !errors.Is(err, ErrInutile) || len(p.Objets) != 1 {
		t.Error("6 bougies : on garde les allumettes")
	}
	p.Bougies = 2
	if p.UtiliserObjet(Allumettes); p.Bougies != 3 || len(p.Objets) != 0 {
		t.Error("les allumettes rallument une bougie, une seule fois")
	}

	p = avec(Sel)
	p.UtiliserObjet(Sel)
	if e, _ := p.JouerLettre("z"); e.Type != "protege" || p.Bougies != 6 {
		t.Error("le sel protège de la première erreur")
	}
	if p.JouerLettre("y"); p.Bougies != 5 {
		t.Error("mais pas de la deuxième")
	}

	p = avec(Miroir)
	if e, _ := p.UtiliserObjet(Miroir); e.Nombre < 1 || len(p.VuePublique().Bonnes) != 1 {
		t.Error("le miroir montre une bonne lettre")
	}

	p = avec(Corbeau)
	p.UtiliserObjet(Corbeau)
	if v := p.VuePublique(); len(v.Mauvaises) != 4 || p.Bougies != 6 {
		t.Error("le corbeau enlève 4 mauvaises lettres sans éteindre de bougie")
	}

	p = avec(Journal)
	if p.UtiliserObjet(Journal); !p.IndiceLu || p.Bougies != 6 {
		t.Error("le journal donne l'indice gratuitement")
	}
	if _, err := p.UtiliserObjet(Journal); !errors.Is(err, ErrPasObjet) {
		t.Error("un objet ne sert qu'une fois")
	}
}

func TestMiroirPeutGagner(t *testing.T) {
	p := partieAvec("bug", Normal)
	p.Objets = []string{Miroir}
	p.JouerLettre("b")
	p.JouerLettre("u")
	if e, _ := p.UtiliserObjet(Miroir); e.Fin != Victoire {
		t.Error("la dernière lettre donnée par le miroir doit finir le mot")
	}
}

func TestOffresNouvelles(t *testing.T) {
	for i := 0; i < 30; i++ {
		for _, objet := range tirerObjets([]string{Sel, Miroir}) {
			if objet == Sel || objet == Miroir {
				t.Fatal("on propose d'abord des objets que le joueur n'a pas")
			}
		}
		if len(tirerObjets(tousLesObjets)) != 3 {
			t.Fatal("il faut toujours 3 objets")
		}
	}
}

func TestCloche(t *testing.T) {
	p := partieAvec("maison", Normal)
	p.Objets = []string{Cloche, Cloche}
	p.UtiliserObjet(Cloche)
	v := p.VuePublique()
	if len(v.Bonnes) != 3 || len(v.Mauvaises) != 3 || p.Bougies != 6 {
		t.Errorf("la cloche doit montrer A, I et O sans éteindre de bougie : %v %v", v.Bonnes, v.Mauvaises)
	}
	if _, err := p.UtiliserObjet(Cloche); !errors.Is(err, ErrInutile) || len(p.Objets) != 1 {
		t.Error("toutes les voyelles sont jouées : on garde la cloche")
	}
}
