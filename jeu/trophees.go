package jeu

import "slices"

// Stats : les chiffres d'un joueur depuis le début
type Stats struct {
	Parties       int `json:"parties"`
	Victoires     int `json:"victoires"`
	Suite         int `json:"suite"` // victoires d'affilée
	MeilleurSuite int `json:"meilleure_suite"`
	MeilleurScore int `json:"meilleur_score"`
	Ascensions    int `json:"ascensions"` // manoirs terminés
	PieceMax      int `json:"piece_max"`
	Lettres       int `json:"lettres"` // bonnes lettres
	Duels         int `json:"duels"`
	Jours         int `json:"jours"` // mots du jour trouvés
}

// Trophee : une récompense
type Trophee struct {
	Code   string `json:"code"`
	Nom    string `json:"nom"`
	Texte  string `json:"texte"`
	Obtenu bool   `json:"obtenu"`
	gagne  func(p *Partie, s Stats) bool
}

func gagnee(p *Partie) bool { return p.Statut == Victoire }

var trophees = []Trophee{
	{Code: "premiere", Nom: "Première nuit", Texte: "Gagner une partie", gagne: func(p *Partie, s Stats) bool { return s.Victoires >= 1 }},
	{Code: "parfait", Nom: "Pas un souffle", Texte: "Gagner sans une seule erreur", gagne: func(p *Partie, s Stats) bool { return gagnee(p) && p.Erreurs == 0 }},
	{Code: "fil", Nom: "Dernière flamme", Texte: "Gagner avec une seule bougie", gagne: func(p *Partie, s Stats) bool { return gagnee(p) && p.Bougies == 1 }},
	{Code: "cauchemar", Nom: "Même pas peur", Texte: "Gagner en cauchemar", gagne: func(p *Partie, s Stats) bool { return gagnee(p) && p.Difficulte == Cauchemar }},
	{Code: "suite3", Nom: "Trois nuits blanches", Texte: "Gagner 3 parties à la suite", gagne: func(p *Partie, s Stats) bool { return s.MeilleurSuite >= 3 }},
	{Code: "suite10", Nom: "Gardien du manoir", Texte: "Gagner 10 parties à la suite", gagne: func(p *Partie, s Stats) bool { return s.MeilleurSuite >= 10 }},
	{Code: "etage", Nom: "À mi-hauteur", Texte: "Atteindre la bibliothèque dans l'ascension", gagne: func(p *Partie, s Stats) bool { return s.PieceMax >= 4 }},
	{Code: "toit", Nom: "L'aube", Texte: "Finir l'ascension", gagne: func(p *Partie, s Stats) bool { return s.Ascensions >= 1 }},
	{Code: "enfer", Nom: "Le nouveau maître", Texte: "Finir l'ascension en cauchemar", gagne: func(p *Partie, s Stats) bool {
		return gagnee(p) && p.Mode == ModeAscension && p.Difficulte == Cauchemar
	}},
	{Code: "score", Nom: "Trésor caché", Texte: "Faire 2 000 points dans une partie", gagne: func(p *Partie, s Stats) bool { return s.MeilleurScore >= 2000 }},
	{Code: "jour", Nom: "Fidèle au rendez-vous", Texte: "Trouver 5 mots du jour", gagne: func(p *Partie, s Stats) bool { return s.Jours >= 5 }},
	{Code: "perdu", Nom: "Elle t'a vu", Texte: "Perdre une partie", gagne: func(p *Partie, s Stats) bool { return p.Statut == Defaite }},
}

// Compter met à jour les chiffres du joueur à la fin d'une partie
func (s *Stats) Compter(p *Partie) {
	s.Parties++
	s.PieceMax = max(s.PieceMax, p.Piece)
	s.MeilleurScore = max(s.MeilleurScore, p.Score)
	if p.Mode == ModeDuel {
		s.Duels++
	}
	if p.Statut != Victoire {
		s.Suite = 0
		return
	}
	s.Victoires++
	s.Suite++
	s.MeilleurSuite = max(s.MeilleurSuite, s.Suite)
	if p.Mode == ModeAscension {
		s.Ascensions++
	}
	if p.Mode == ModeJour {
		s.Jours++
	}
}

// NouveauxTrophees donne les codes gagnés avec cette partie
func NouveauxTrophees(p *Partie, s Stats, deja []string) []string {
	var liste []string
	for _, t := range trophees {
		if !slices.Contains(deja, t.Code) && t.gagne(p, s) {
			liste = append(liste, t.Code)
		}
	}
	return liste
}

// ListeTrophees donne tous les trophées, avec ceux du joueur cochés
func ListeTrophees(obtenus []string) []Trophee {
	liste := slices.Clone(trophees)
	for i := range liste {
		liste[i].Obtenu = slices.Contains(obtenus, liste[i].Code)
	}
	return liste
}
