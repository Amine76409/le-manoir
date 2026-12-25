package serveur

import (
	"encoding/json"
	"fmt"
	"net/http"

	"manoir/jeu"
	"manoir/stockage"
)

// Reponse : ce que reçoit le navigateur après chaque action
type Reponse struct {
	Pseudo     string           `json:"pseudo"`
	Partie     *jeu.Vue         `json:"partie"`
	Evenement  *jeu.Evenement   `json:"evenement"`
	Stats      jeu.Stats        `json:"stats"`
	Trophees   []jeu.Trophee    `json:"trophees"`
	Nouveaux   []string         `json:"nouveaux"` // les trophées gagnés à l'instant
	Scores     []stockage.Score `json:"scores"`
	Categories []string         `json:"categories"`
	JourFait   bool             `json:"jour_fait"`
}

func (s *Serveur) preparer(j *stockage.Joueur) Reponse {
	rep := Reponse{
		Pseudo: j.Pseudo, Stats: j.Stats, Trophees: jeu.ListeTrophees(j.Trophees), Nouveaux: []string{},
		Scores: s.coffre.Scores(10), Categories: jeu.Categories(), JourFait: j.Jour == s.aujour(),
	}
	if j.Partie != nil {
		vue := j.Partie.VuePublique()
		rep.Partie = &vue
	}
	return rep
}

func envoyer(w http.ResponseWriter, code int, donnees any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(code)
	err := json.NewEncoder(w).Encode(donnees)
	if err != nil {
		fmt.Println("Réponse coupée :", err)
	}
}

func envoyerErreur(w http.ResponseWriter, code int, message string) {
	envoyer(w, code, map[string]string{"erreur": message})
}

// lire range le JSON reçu dans "resultat" (4 Ko au maximum)
func lire(w http.ResponseWriter, r *http.Request, resultat any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	err := json.NewDecoder(r.Body).Decode(resultat)
	if err != nil {
		envoyerErreur(w, http.StatusBadRequest, "demande illisible")
		return false
	}
	return true
}
