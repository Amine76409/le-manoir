package stockage

import (
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"time"

	"manoir/jeu"
)

// Joueur : tout ce qu'on garde sur quelqu'un
type Joueur struct {
	Pseudo   string      `json:"pseudo"`
	Partie   *jeu.Partie `json:"partie"`
	Stats    jeu.Stats   `json:"stats"`
	Trophees []string    `json:"trophees"`
	Jour     string      `json:"jour"` // le dernier mot du jour joué
	Vus      []string    `json:"vus"`  // les derniers mots, pour ne pas les revoir
}

// Score : une ligne du tableau
type Score struct {
	Pseudo     string    `json:"pseudo"`
	Points     int       `json:"points"`
	Mode       string    `json:"mode"`
	Difficulte string    `json:"difficulte"`
	Mot        string    `json:"mot"`
	Statut     string    `json:"statut"`
	Bougies    int       `json:"bougies"`
	Piece      int       `json:"piece"`
	Date       time.Time `json:"date"`
}

type contenu struct {
	Joueurs map[string]*Joueur `json:"joueurs"`
	Scores  []Score            `json:"scores"`
}

const (
	maxScores = 200
	maxVus    = 40
)

// Coffre garde tout en mémoire et dans un fichier JSON.
// Le verrou évite que deux demandes changent les données en même temps.
type Coffre struct {
	verrou  sync.Mutex
	fichier string
	donnees contenu
}

// Ouvrir lit le fichier, ou commence un coffre vide
func Ouvrir(fichier string) (*Coffre, error) {
	c := &Coffre{fichier: fichier, donnees: contenu{Joueurs: map[string]*Joueur{}}}

	texte, err := os.ReadFile(fichier)
	if errors.Is(err, fs.ErrNotExist) {
		return c, nil
	}
	if err != nil {
		return nil, err
	}
	err = json.Unmarshal(texte, &c.donnees)
	if err != nil {
		// fichier abîmé : on le met de côté au lieu de l'effacer
		cote := fichier + ".abime"
		fmt.Println("Sauvegarde illisible, je la garde dans", cote)
		c.donnees = contenu{Joueurs: map[string]*Joueur{}}
		return c, os.Rename(fichier, cote)
	}
	if c.donnees.Joueurs == nil {
		c.donnees.Joueurs = map[string]*Joueur{}
	}
	return c, nil
}

// Avec donne le joueur à une fonction, puis enregistre.
// Personne d'autre ne peut toucher aux données pendant ce temps.
func (c *Coffre) Avec(id string, action func(j *Joueur) error) error {
	c.verrou.Lock()
	defer c.verrou.Unlock()

	j, existe := c.donnees.Joueurs[id]
	if !existe {
		j = &Joueur{Trophees: []string{}, Vus: []string{}}
		c.donnees.Joueurs[id] = j
	}
	err := action(j)
	if err != nil {
		return err
	}
	return c.enregistrer()
}

// AjouterScore range un score. À appeler dans Avec : le verrou est déjà pris.
func (c *Coffre) AjouterScore(s Score) {
	c.donnees.Scores = append(c.donnees.Scores, s)
	sort.SliceStable(c.donnees.Scores, func(i, j int) bool {
		return c.donnees.Scores[i].Points > c.donnees.Scores[j].Points
	})
	if len(c.donnees.Scores) > maxScores {
		c.donnees.Scores = c.donnees.Scores[:maxScores]
	}
}

// Scores donne les meilleurs scores. À appeler dans Avec.
func (c *Coffre) Scores(nombre int) []Score {
	n := min(nombre, len(c.donnees.Scores))
	return append([]Score{}, c.donnees.Scores[:n]...)
}

// Retenir ajoute des mots déjà vus et oublie les plus vieux
func (j *Joueur) Retenir(mots []string) {
	j.Vus = append([]string{}, mots...)
	if len(j.Vus) > maxVus {
		j.Vus = j.Vus[len(j.Vus)-maxVus:]
	}
}

// enregistrer écrit d'abord un fichier à côté, puis le renomme :
// si l'ordinateur s'éteint au milieu, l'ancienne sauvegarde reste bonne.
func (c *Coffre) enregistrer() error {
	texte, err := json.MarshalIndent(c.donnees, "", "  ")
	if err != nil {
		return err
	}
	err = os.MkdirAll(filepath.Dir(c.fichier), 0o755)
	if err != nil {
		return err
	}
	temporaire := c.fichier + ".tmp"
	err = os.WriteFile(temporaire, texte, 0o600)
	if err != nil {
		return err
	}
	return os.Rename(temporaire, c.fichier)
}
