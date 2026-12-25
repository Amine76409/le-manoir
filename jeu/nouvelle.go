package jeu

import "time"

// Les difficultés
const (
	Facile    = "facile"    // l'indice est offert
	Normal    = "normal"    // 6 bougies
	Cauchemar = "cauchemar" // 4 bougies, et le vent souffle si tu attends
)

// Le temps avant un coup de vent en cauchemar
const DelaiSouffle = 25 * time.Second

// les tests changent l'heure
var maintenant = time.Now

// Reglages : ce que le joueur a choisi dans le menu
type Reglages struct {
	Mode       string `json:"mode"`
	Difficulte string `json:"difficulte"`
	Categorie  string `json:"categorie"`
	Mot        string `json:"mot"`    // pour le duel
	Indice     string `json:"indice"` // pour le duel
	Date       string `json:"-"`      // pour le mot du jour
}

// Nouvelle prépare une partie
func Nouvelle(r Reglages, vus []string) (*Partie, error) {
	p := &Partie{
		Mode: r.Mode, Difficulte: r.Difficulte, Categorie: r.Categorie,
		Bougies: MaxBougies, Statut: EnCours,
		Objets: []string{}, Offres: []string{}, Vus: vus,
	}
	if p.Difficulte != Facile && p.Difficulte != Cauchemar {
		p.Difficulte = Normal
	}

	switch r.Mode {
	case ModeNuit:
		p.Mot = choisirMot(r.Categorie, 3, 20, vus)
	case ModeAscension:
		p.Categorie = "" // les mots viennent de partout
		p.Piece = 1
		p.Objets = []string{Sel} // un petit cadeau pour commencer
		p.Mot = motDeLaPiece(p)
	case ModeJour:
		// pareil pour tout le monde : pas de choix de difficulté
		p.Difficulte = Normal
		p.Jour = r.Date
		p.Mot = MotDuJour(r.Date)
	case ModeDuel:
		message := MotDuelValide(r.Mot)
		if message != "" {
			return nil, erreurMot(message)
		}
		p.Mot = Mot{Texte: nettoyer(r.Mot, 40), Indice: nettoyer(r.Indice, 80), Categorie: "Duel"}
	default:
		return nil, ErrMode
	}

	if p.Difficulte == Cauchemar {
		p.Bougies = 4
	}
	p.commencerMot()
	return p, nil
}

// commencerMot remet à zéro ce qui dépend du mot
func (p *Partie) commencerMot() {
	p.Lettres = ""
	p.Serie = 0
	p.IndiceLu = p.Difficulte == Facile && p.Mot.Indice != ""
	p.Vus = append(p.Vus, p.Mot.Texte)
	p.relancerSouffle()
}

// relancerSouffle recommence le compte à rebours du vent
func (p *Partie) relancerSouffle() {
	if p.Difficulte == Cauchemar {
		p.Souffle = maintenant().Add(DelaiSouffle)
	}
}

// Reprendre redonne du temps au joueur quand il revient
func (p *Partie) Reprendre() {
	p.relancerSouffle()
}
