package jeu

import (
	"slices"
	"strings"
)

// L'ascension : 7 pièces, de la cave au toit. Les mots sont de plus en plus longs
// et les bougies éteintes restent éteintes.
const Pieces = 7

var nomsPieces = []string{"La cave", "La cuisine", "Le salon", "La bibliothèque", "La chambre rouge", "Le grenier", "Le toit"}

// La taille des mots de chaque pièce
var tailles = [][2]int{{3, 5}, {5, 6}, {6, 7}, {7, 8}, {8, 9}, {9, 10}, {10, 14}}

// Les objets magiques
const (
	Allumettes = "allumettes" // rallume une bougie
	Miroir     = "miroir"     // montre une lettre
	Sel        = "sel"        // la prochaine erreur est gratuite
	Corbeau    = "corbeau"    // enlève 4 mauvaises lettres
	Journal    = "journal"    // donne l'indice
	Cloche     = "cloche"     // montre les voyelles
)

var tousLesObjets = []string{Allumettes, Miroir, Sel, Corbeau, Journal, Cloche}

// on ne peut pas porter plus de 4 objets
const maxObjets = 4

func motDeLaPiece(p *Partie) Mot {
	t := tailles[p.Piece-1]
	return choisirMot(p.Categorie, t[0], t[1], p.Vus)
}

// tirerObjets propose 3 objets différents au hasard,
// et évite ceux que le joueur porte déjà si c'est possible
func tirerObjets(deja []string) []string {
	reste := slices.Clone(tousLesObjets)
	for _, objet := range deja {
		if place := slices.Index(reste, objet); place >= 0 && len(reste) > 3 {
			reste = slices.Delete(reste, place, place+1)
		}
	}
	var offres []string
	for len(offres) < 3 {
		i := hasard(len(reste))
		offres = append(offres, reste[i])
		reste = slices.Delete(reste, i, i+1)
	}
	return offres
}

// ChoisirObjet prend un objet et ouvre la porte de la pièce suivante
func (p *Partie) ChoisirObjet(nom string) (Evenement, error) {
	if p.Statut != Choix {
		return Evenement{}, ErrPasDeChoix
	}
	if !slices.Contains(p.Offres, nom) {
		return Evenement{}, ErrPasObjet
	}
	p.Objets = append(p.Objets, nom)
	if len(p.Objets) > maxObjets {
		p.Objets = p.Objets[1:] // le plus ancien tombe
	}

	p.Piece++
	p.Offres = []string{}
	p.Statut = EnCours
	p.Bougies = min(p.Bougies+1, MaxBougies)
	p.Mot = motDeLaPiece(p)
	p.commencerMot()
	return Evenement{Type: "entree"}, nil
}

// UtiliserObjet se sert d'un objet, puis il disparaît
func (p *Partie) UtiliserObjet(nom string) (Evenement, error) {
	if p.Statut != EnCours {
		return Evenement{}, ErrFinie
	}
	place := slices.Index(p.Objets, nom)
	if place < 0 {
		return Evenement{}, ErrPasObjet
	}

	e := Evenement{Type: nom}
	switch nom {
	case Allumettes:
		if p.Bougies >= MaxBougies {
			return Evenement{}, ErrInutile
		}
		p.Bougies++
	case Sel:
		if p.Protege {
			return Evenement{}, ErrInutile
		}
		p.Protege = true
	case Journal:
		if p.IndiceLu || p.Mot.Indice == "" {
			return Evenement{}, ErrInutile
		}
		p.IndiceLu = true
	case Cloche:
		avant := len(p.Lettres)
		for _, c := range "aeiouy" {
			if !p.jouee(c) {
				p.Lettres += string(c)
			}
		}
		if len(p.Lettres) == avant {
			return Evenement{}, ErrInutile
		}
	case Miroir:
		cachees := p.lettresCachees()
		c := string(cachees[hasard(len(cachees))])
		p.Lettres += c
		e.Lettre = strings.ToUpper(c)
		e.Nombre = strings.Count(Simplifier(p.Mot.Texte), c)
	case Corbeau:
		mauvaises := p.mauvaisesLettres()
		if len(mauvaises) == 0 {
			return Evenement{}, ErrInutile
		}
		for i := 0; i < 4 && len(mauvaises) > 0; i++ {
			j := hasard(len(mauvaises))
			p.Lettres += string(mauvaises[j])
			mauvaises = slices.Delete(mauvaises, j, j+1)
		}
	}

	p.Objets = slices.Delete(p.Objets, place, place+1)
	p.relancerSouffle()
	p.verifierVictoire(&e)
	return e, nil
}

// lettresCachees : les lettres du mot qu'il reste à trouver
func (p *Partie) lettresCachees() []rune {
	var liste []rune
	for _, c := range Simplifier(p.Mot.Texte) {
		if !p.jouee(c) && !slices.Contains(liste, c) {
			liste = append(liste, c)
		}
	}
	return liste
}

// mauvaisesLettres : les lettres pas encore jouées qui ne sont pas dans le mot
func (p *Partie) mauvaisesLettres() []rune {
	var liste []rune
	mot := Simplifier(p.Mot.Texte)
	for c := 'a'; c <= 'z'; c++ {
		if !p.jouee(c) && !strings.ContainsRune(mot, c) {
			liste = append(liste, c)
		}
	}
	return liste
}
