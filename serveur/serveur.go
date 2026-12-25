package serveur

import (
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"time"

	"manoir/stockage"
)

// Serveur relie les pages, les règles du jeu et la sauvegarde
type Serveur struct {
	coffre *stockage.Coffre
	aujour func() string // la date du jour, "2026-12-25"
}

// Nouveau prépare toutes les adresses du site
func Nouveau(coffre *stockage.Coffre, pages fs.FS) http.Handler {
	s := &Serveur{
		coffre: coffre,
		aujour: func() string { return time.Now().Format("2006-01-02") },
	}
	return s.routes(pages)
}

func (s *Serveur) routes(pages fs.FS) http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/etat", s.etat)
	mux.HandleFunc("POST /api/pseudo", s.pseudo)
	mux.HandleFunc("POST /api/partie", s.nouvellePartie)
	mux.HandleFunc("POST /api/lettre", s.lettre)
	mux.HandleFunc("POST /api/mot", s.mot)
	mux.HandleFunc("POST /api/indice", s.indice)
	mux.HandleFunc("POST /api/objet", s.objet)
	mux.HandleFunc("POST /api/choix", s.choix)
	mux.HandleFunc("POST /api/souffle", s.souffle)
	mux.HandleFunc("POST /api/abandon", s.abandon)
	mux.HandleFunc("POST /api/fermer", s.fermer)
	mux.Handle("GET /", http.FileServerFS(pages))

	return mux
}

// Ecouter cherche un port libre à partir de celui demandé
func Ecouter(port int) (net.Listener, error) {
	var err error
	for p := port; p < port+20; p++ {
		var ecoute net.Listener
		ecoute, err = net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", p))
		if err == nil {
			return ecoute, nil
		}
	}
	return nil, err
}
