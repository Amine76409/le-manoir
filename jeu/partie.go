package jeu

import (
	"errors"
	"strings"
	"time"
)

// Les modes de jeu
const (
	ModeNuit      = "nuit"      // un seul mot
	ModeAscension = "ascension" // 7 pièces à traverser
	ModeJour      = "jour"      // le même mot pour tous, une fois par jour
	ModeDuel      = "duel"      // un ami écrit le mot
)

// L'état d'une partie
const (
	EnCours  = "en cours"
	Choix    = "choix" // on choisit un objet entre deux pièces
	Victoire = "victoire"
	Defaite  = "defaite"
)

const MaxBougies = 6

// Les erreurs que le joueur peut voir
var (
	ErrFinie       = errors.New("la partie est finie")
	ErrLettre      = errors.New("choisis une lettre entre A et Z")
	ErrDejaJouee   = errors.New("cette lettre est déjà jouée")
	ErrTaille      = errors.New("ce mot n'a pas le bon nombre de lettres")
	ErrTropPeu     = errors.New("il faut au moins 2 bougies pour proposer un mot")
	ErrIndice      = errors.New("il faut au moins 2 bougies pour payer l'indice")
	ErrPasObjet    = errors.New("tu n'as pas cet objet")
	ErrInutile     = errors.New("cet objet ne sert à rien maintenant")
	ErrPasDeChoix  = errors.New("il n'y a rien à choisir")
	ErrDejaIndice  = errors.New("tu as déjà lu l'indice")
	ErrPasDIndice  = errors.New("ton ami n'a pas laissé d'indice")
	ErrPasEncore   = errors.New("le vent n'a pas encore soufflé")
	ErrMode        = errors.New("ce mode n'existe pas")
	ErrDejaJouJour = errors.New("tu as déjà joué le mot du jour, reviens demain")
)

// Partie : tout ce qu'il faut pour jouer, sauvegarder et reprendre
type Partie struct {
	Mode       string    `json:"mode"`
	Difficulte string    `json:"difficulte"`
	Categorie  string    `json:"categorie"` // vide = toutes
	Mot        Mot       `json:"mot"`
	Lettres    string    `json:"lettres"` // les lettres jouées
	Bougies    int       `json:"bougies"`
	Statut     string    `json:"statut"`
	Score      int       `json:"score"`
	Serie      int       `json:"serie"` // bonnes lettres à la suite
	IndiceLu   bool      `json:"indice_lu"`
	Protege    bool      `json:"protege"` // le sel : la prochaine erreur est gratuite
	Erreurs    int       `json:"erreurs"` // depuis le début de la partie
	Piece      int       `json:"piece"`   // 1 à 7 dans l'ascension
	Objets     []string  `json:"objets"`
	Offres     []string  `json:"offres"` // les objets proposés entre deux pièces
	Vus        []string  `json:"vus"`
	Souffle    time.Time `json:"souffle"` // l'heure du prochain coup de vent (cauchemar)
	Jour       string    `json:"jour"`
}

// Evenement dit à l'écran ce qui vient de se passer
type Evenement struct {
	Type     string `json:"type"`     // "juste", "rate", "protege", "victoire"...
	Lettre   string `json:"lettre"`   // la lettre jouée
	Nombre   int    `json:"nombre"`   // combien de fois elle est dans le mot
	Eteintes int    `json:"eteintes"` // bougies perdues
	Points   int    `json:"points"`
	Fin      string `json:"fin"` // "victoire", "defaite", "piece" ou vide
}

// jouee dit si une lettre a déjà été jouée
func (p *Partie) jouee(c rune) bool {
	return strings.ContainsRune(p.Lettres, c)
}

// motComplet dit si toutes les lettres sont trouvées
func (p *Partie) motComplet() bool {
	for _, c := range Simplifier(p.Mot.Texte) {
		if !p.jouee(c) {
			return false
		}
	}
	return true
}

// JouerLettre propose une lettre
func (p *Partie) JouerLettre(texte string) (Evenement, error) {
	if p.Statut != EnCours {
		return Evenement{}, ErrFinie
	}
	simple := Simplifier(texte)
	if len(simple) != 1 {
		return Evenement{}, ErrLettre
	}
	c := rune(simple[0])
	if p.jouee(c) {
		return Evenement{}, ErrDejaJouee
	}

	p.Lettres += simple
	p.relancerSouffle()
	e := Evenement{Type: "juste", Lettre: strings.ToUpper(simple)}
	e.Nombre = strings.Count(Simplifier(p.Mot.Texte), simple)
	if e.Nombre == 0 {
		p.rater(&e, 1)
		return e, nil
	}

	// plus la série est longue, plus on gagne de points
	p.Serie++
	e.Points = p.gagner(10*e.Nombre + 5*(p.Serie-1))
	p.verifierVictoire(&e)
	return e, nil
}

// ProposerMot propose le mot entier. Une erreur coûte 2 bougies, comme dans le TP.
func (p *Partie) ProposerMot(texte string) (Evenement, error) {
	if p.Statut != EnCours {
		return Evenement{}, ErrFinie
	}
	if p.Bougies < 2 {
		return Evenement{}, ErrTropPeu
	}
	proposition, bon := Simplifier(texte), Simplifier(p.Mot.Texte)
	if len(proposition) != len(bon) {
		return Evenement{}, ErrTaille
	}

	p.relancerSouffle()
	e := Evenement{Type: "juste"}
	if proposition != bon {
		p.rater(&e, 2)
		return e, nil
	}

	// chaque lettre devinée d'un coup rapporte plus
	manquantes := 0
	for _, c := range bon {
		if !p.jouee(c) {
			manquantes++
			p.Lettres += string(c)
		}
	}
	e.Nombre = manquantes
	e.Points = p.gagner(25 * manquantes)
	p.verifierVictoire(&e)
	return e, nil
}

// LireIndice montre l'indice contre une bougie
func (p *Partie) LireIndice() (Evenement, error) {
	if p.Statut != EnCours {
		return Evenement{}, ErrFinie
	}
	if p.IndiceLu {
		return Evenement{}, ErrDejaIndice
	}
	if p.Mot.Indice == "" {
		return Evenement{}, ErrPasDIndice
	}
	if p.Bougies < 2 {
		return Evenement{}, ErrIndice
	}
	p.IndiceLu = true
	p.Bougies--
	p.relancerSouffle()
	return Evenement{Type: "indice", Eteintes: 1}, nil
}

// Souffler éteint une bougie si le joueur a trop attendu (cauchemar)
func (p *Partie) Souffler() (Evenement, error) {
	if p.Statut != EnCours {
		return Evenement{}, ErrFinie
	}
	if p.Souffle.IsZero() || maintenant().Before(p.Souffle) {
		return Evenement{}, ErrPasEncore
	}
	p.relancerSouffle()
	e := Evenement{Type: "vent"}
	p.rater(&e, 1)
	if e.Type == "rate" {
		e.Type = "vent"
	}
	return e, nil
}

// Abandonner donne la partie à la créature
func (p *Partie) Abandonner() (Evenement, error) {
	if p.Statut != EnCours && p.Statut != Choix {
		return Evenement{}, ErrFinie
	}
	e := Evenement{Type: "abandon", Eteintes: p.Bougies, Fin: Defaite}
	p.Bougies = 0
	p.Statut = Defaite
	return e, nil
}

// rater éteint des bougies, sauf si le sel protège le joueur
func (p *Partie) rater(e *Evenement, nombre int) {
	p.Serie = 0
	p.Erreurs++
	if p.Protege {
		p.Protege = false
		e.Type = "protege"
		return
	}
	e.Type = "rate"
	e.Eteintes = min(nombre, p.Bougies)
	p.Bougies -= e.Eteintes
	if p.Bougies == 0 {
		p.Statut = Defaite
		e.Fin = Defaite
	}
}

// gagner ajoute des points : le cauchemar rapporte le double
func (p *Partie) gagner(points int) int {
	switch p.Difficulte {
	case Facile:
		points = points / 2
	case Cauchemar:
		points = points * 2
	}
	p.Score += points
	return points
}

// verifierVictoire regarde si le mot est fini
func (p *Partie) verifierVictoire(e *Evenement) {
	if !p.motComplet() {
		return
	}
	// un bonus pour chaque bougie encore allumée
	e.Points += p.gagner(50 + 30*p.Bougies)
	if p.Mode == ModeAscension && p.Piece < Pieces {
		p.Statut = Choix
		p.Offres = tirerObjets(p.Objets)
		e.Fin = "piece"
		return
	}
	if p.Mode == ModeAscension {
		e.Points += p.gagner(500)
	}
	p.Statut = Victoire
	e.Fin = Victoire
}
