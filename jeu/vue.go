package jeu

import "strings"

// Vue : ce que le navigateur a le droit de voir.
// Le mot secret n'y est jamais tant que la partie n'est pas finie :
// même en ouvrant les outils du navigateur, on ne peut pas tricher.
type Vue struct {
	Mode       string   `json:"mode"`
	Difficulte string   `json:"difficulte"`
	Cases      []Case   `json:"cases"`
	Bonnes     []string `json:"bonnes"`
	Mauvaises  []string `json:"mauvaises"`
	Bougies    int      `json:"bougies"`
	Max        int      `json:"max"`
	Statut     string   `json:"statut"`
	Score      int      `json:"score"`
	Serie      int      `json:"serie"`
	Categorie  string   `json:"categorie"`
	Indice     string   `json:"indice"`
	APayer     bool     `json:"a_payer"` // il y a un indice à acheter
	Protege    bool     `json:"protege"`
	Piece      int      `json:"piece"`
	Pieces     int      `json:"pieces"`
	NomPiece   string   `json:"nom_piece"`
	Objets     []string `json:"objets"`
	Offres     []string `json:"offres"`
	Mot        string   `json:"mot"`   // seulement à la fin
	Reste      int      `json:"reste"` // millisecondes avant le vent, 0 = pas de vent
	Delai      int      `json:"delai"` // la durée totale du compte à rebours
	Erreurs    int      `json:"erreurs"`
}

// Case : une lettre du mot
type Case struct {
	Lettre string `json:"lettre"` // vide si elle est cachée
	Signe  bool   `json:"signe"`  // un tiret ou un espace, toujours visible
	Ratee  bool   `json:"ratee"`  // montrée seulement parce qu'on a perdu
}

// VuePublique prépare ce qu'on envoie au navigateur
func (p *Partie) VuePublique() Vue {
	v := Vue{
		Mode: p.Mode, Difficulte: p.Difficulte, Bougies: p.Bougies, Max: MaxBougies,
		Statut: p.Statut, Score: p.Score, Serie: p.Serie, Categorie: p.Mot.Categorie,
		Protege: p.Protege, Piece: p.Piece, Pieces: Pieces, Objets: p.Objets, Offres: p.Offres,
		Bonnes: []string{}, Mauvaises: []string{}, Erreurs: p.Erreurs,
	}

	finie := p.Statut != EnCours
	for _, c := range p.Mot.Texte {
		simple := lettreSimple(c)
		k := Case{}
		switch {
		case !estLettre(simple):
			k = Case{Lettre: string(c), Signe: true}
		case p.jouee(simple):
			k.Lettre = strings.ToUpper(string(c))
		case finie:
			k = Case{Lettre: strings.ToUpper(string(c)), Ratee: true}
		}
		v.Cases = append(v.Cases, k)
	}

	mot := Simplifier(p.Mot.Texte)
	for _, c := range p.Lettres {
		lettre := strings.ToUpper(string(c))
		if strings.ContainsRune(mot, c) {
			v.Bonnes = append(v.Bonnes, lettre)
		} else {
			v.Mauvaises = append(v.Mauvaises, lettre)
		}
	}

	if p.IndiceLu || finie {
		v.Indice = p.Mot.Indice
	}
	v.APayer = !p.IndiceLu && p.Mot.Indice != ""
	if finie {
		v.Mot = p.Mot.Texte
	}
	if p.Mode == ModeAscension {
		v.NomPiece = nomsPieces[p.Piece-1]
	}
	if p.Difficulte == Cauchemar && !finie {
		v.Reste = max(1, int(p.Souffle.Sub(maintenant()).Milliseconds()))
		v.Delai = int(DelaiSouffle.Milliseconds())
	}
	return v
}
