package serveur

import (
	"encoding/csv"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"manoir/jeu"
	"manoir/stockage"
)

var errPasDePartie = errors.New("aucune partie en cours")

// demande : tout ce que le navigateur peut envoyer
type demande struct {
	Lettre string `json:"lettre"`
	Mot    string `json:"mot"`
	Nom    string `json:"nom"`
}

// jouer fait une action sur la partie, compte les points si elle est finie,
// sauvegarde, puis répond. Toutes les actions du jeu passent par ici.
func (s *Serveur) jouer(w http.ResponseWriter, r *http.Request, action func(p *jeu.Partie) (jeu.Evenement, error)) {
	var rep Reponse
	err := s.coffre.Avec(identifiant(w, r), func(j *stockage.Joueur) error {
		if j.Partie == nil {
			return errPasDePartie
		}
		evenement, err := action(j.Partie)
		if err != nil {
			return err
		}
		var nouveaux []string
		if j.Partie.Statut == jeu.Victoire || j.Partie.Statut == jeu.Defaite {
			nouveaux = s.terminer(j)
		}
		rep = s.preparer(j)
		rep.Evenement = &evenement
		rep.Nouveaux = append(rep.Nouveaux, nouveaux...)
		return nil
	})
	if err != nil {
		envoyerErreur(w, http.StatusConflict, err.Error())
		return
	}
	envoyer(w, http.StatusOK, rep)
}

// terminer compte la partie dans les statistiques et range le score
func (s *Serveur) terminer(j *stockage.Joueur) []string {
	p := j.Partie
	j.Stats.Compter(p)
	j.Stats.Lettres += len(p.VuePublique().Bonnes)
	nouveaux := jeu.NouveauxTrophees(p, j.Stats, j.Trophees)
	j.Trophees = append(j.Trophees, nouveaux...)
	j.Retenir(p.Vus)

	pseudo := j.Pseudo
	if pseudo == "" {
		pseudo = "Inconnu"
	}
	if p.Score > 0 && p.Mode != jeu.ModeDuel {
		s.coffre.AjouterScore(stockage.Score{
			Pseudo: pseudo, Points: p.Score, Mode: p.Mode, Difficulte: p.Difficulte, Mot: p.Mot.Texte,
			Statut: p.Statut, Bougies: p.Bougies, Piece: p.Piece, Date: time.Now(),
		})
	}
	return nouveaux
}

// etat donne tout au chargement de la page
func (s *Serveur) etat(w http.ResponseWriter, r *http.Request) {
	var rep Reponse
	err := s.coffre.Avec(identifiant(w, r), func(j *stockage.Joueur) error {
		if j.Partie != nil {
			j.Partie.Reprendre()
		}
		rep = s.preparer(j)
		return nil
	})
	if err != nil {
		envoyerErreur(w, http.StatusInternalServerError, "la sauvegarde ne marche pas")
		return
	}
	envoyer(w, http.StatusOK, rep)
}

func (s *Serveur) pseudo(w http.ResponseWriter, r *http.Request) {
	var d demande
	if !lire(w, r, &d) {
		return
	}
	pseudo := []rune(strings.Join(strings.Fields(d.Nom), " "))
	if len(pseudo) < 2 || len(pseudo) > 16 {
		envoyerErreur(w, http.StatusBadRequest, "ton nom doit avoir entre 2 et 16 caractères")
		return
	}
	var rep Reponse
	err := s.coffre.Avec(identifiant(w, r), func(j *stockage.Joueur) error {
		j.Pseudo = string(pseudo)
		rep = s.preparer(j)
		return nil
	})
	if err != nil {
		envoyerErreur(w, http.StatusInternalServerError, "la sauvegarde ne marche pas")
		return
	}
	envoyer(w, http.StatusOK, rep)
}

func (s *Serveur) nouvellePartie(w http.ResponseWriter, r *http.Request) {
	var choix jeu.Reglages
	if !lire(w, r, &choix) {
		return
	}
	choix.Date = s.aujour()

	var rep Reponse
	err := s.coffre.Avec(identifiant(w, r), func(j *stockage.Joueur) error {
		if choix.Mode == jeu.ModeJour && j.Jour == choix.Date {
			return jeu.ErrDejaJouJour
		}
		p, err := jeu.Nouvelle(choix, j.Vus)
		if err != nil {
			return err
		}
		if choix.Mode == jeu.ModeJour {
			j.Jour = choix.Date
		}
		j.Partie = p
		rep = s.preparer(j)
		rep.Evenement = &jeu.Evenement{Type: "debut"}
		return nil
	})
	if err != nil {
		envoyerErreur(w, http.StatusConflict, err.Error())
		return
	}
	envoyer(w, http.StatusOK, rep)
}

func (s *Serveur) lettre(w http.ResponseWriter, r *http.Request) {
	var d demande
	if lire(w, r, &d) {
		s.jouer(w, r, func(p *jeu.Partie) (jeu.Evenement, error) { return p.JouerLettre(d.Lettre) })
	}
}

func (s *Serveur) mot(w http.ResponseWriter, r *http.Request) {
	var d demande
	if lire(w, r, &d) {
		s.jouer(w, r, func(p *jeu.Partie) (jeu.Evenement, error) { return p.ProposerMot(d.Mot) })
	}
}

func (s *Serveur) objet(w http.ResponseWriter, r *http.Request) {
	var d demande
	if lire(w, r, &d) {
		s.jouer(w, r, func(p *jeu.Partie) (jeu.Evenement, error) { return p.UtiliserObjet(d.Nom) })
	}
}

func (s *Serveur) choix(w http.ResponseWriter, r *http.Request) {
	var d demande
	if lire(w, r, &d) {
		s.jouer(w, r, func(p *jeu.Partie) (jeu.Evenement, error) { return p.ChoisirObjet(d.Nom) })
	}
}

func (s *Serveur) indice(w http.ResponseWriter, r *http.Request) {
	s.jouer(w, r, (*jeu.Partie).LireIndice)
}

func (s *Serveur) souffle(w http.ResponseWriter, r *http.Request) {
	s.jouer(w, r, (*jeu.Partie).Souffler)
}

func (s *Serveur) abandon(w http.ResponseWriter, r *http.Request) {
	s.jouer(w, r, (*jeu.Partie).Abandonner)
}

// fermer range une partie finie, pour revenir au menu
func (s *Serveur) fermer(w http.ResponseWriter, r *http.Request) {
	var rep Reponse
	err := s.coffre.Avec(identifiant(w, r), func(j *stockage.Joueur) error {
		if j.Partie != nil && (j.Partie.Statut == jeu.Victoire || j.Partie.Statut == jeu.Defaite) {
			j.Partie = nil
		}
		rep = s.preparer(j)
		return nil
	})
	if err != nil {
		envoyerErreur(w, http.StatusInternalServerError, "la sauvegarde ne marche pas")
		return
	}
	envoyer(w, http.StatusOK, rep)
}

// scoresCSV donne les scores dans un fichier, comme le scores.csv du TP
func (s *Serveur) scoresCSV(w http.ResponseWriter, r *http.Request) {
	var scores []stockage.Score
	err := s.coffre.Avec(identifiant(w, r), func(j *stockage.Joueur) error {
		scores = s.coffre.Scores(200)
		return nil
	})
	if err != nil {
		envoyerErreur(w, http.StatusInternalServerError, "la sauvegarde ne marche pas")
		return
	}
	w.Header().Set("Content-Type", "text/csv; charset=utf-8")
	w.Header().Set("Content-Disposition", `attachment; filename="scores.csv"`)
	w.Write([]byte("\ufeff")) // pour que Excel lise bien les accents
	c := csv.NewWriter(w)
	c.Comma = ';'
	c.Write([]string{"pseudo", "points", "mode", "difficulte", "mot", "statut", "bougies", "date"})
	for _, l := range scores {
		pseudo := l.Pseudo
		if strings.ContainsAny(pseudo[:1], "=+-@") {
			pseudo = "'" + pseudo // Excel ne doit pas croire que c'est une formule
		}
		c.Write([]string{pseudo, strconv.Itoa(l.Points), l.Mode, l.Difficulte, l.Mot, l.Statut, strconv.Itoa(l.Bougies), l.Date.Format("02/01/2006 15:04")})
	}
	c.Flush()
}
