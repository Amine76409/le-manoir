package serveur

import (
	"fmt"
	"io/fs"
	"mime"
	"net"
	"net/http"
	"strings"
	"time"

	"manoir/stockage"
)

// Serveur relie les pages, les règles du jeu et la sauvegarde
type Serveur struct {
	coffre *stockage.Coffre
	aujour func() string // la date du jour, "2026-12-25"
}

// Windows se trompe parfois sur le type des fichiers : on le dit nous-mêmes
func init() {
	mime.AddExtensionType(".js", "text/javascript; charset=utf-8")
	mime.AddExtensionType(".css", "text/css; charset=utf-8")
	mime.AddExtensionType(".svg", "image/svg+xml")
	mime.AddExtensionType(".woff2", "font/woff2")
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
	mux.HandleFunc("GET /scores.csv", s.scoresCSV)
	mux.Handle("GET /", http.FileServerFS(pages))

	return proteger(mux)
}

// proteger ajoute les règles de sécurité à toutes les réponses
func proteger(suite http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'")
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("Cache-Control", "no-cache")
		// la 3D et les polices ne changent jamais : le navigateur les garde une journée
		if strings.HasPrefix(r.URL.Path, "/vendor/") || strings.HasPrefix(r.URL.Path, "/polices/") {
			h.Set("Cache-Control", "max-age=86400")
		}

		// le jeu est seulement pour cet ordinateur
		if !local(r.Host) {
			http.Error(w, "Le manoir est seulement ouvert sur cet ordinateur.", http.StatusForbidden)
			return
		}
		// un autre site ne doit pas pouvoir jouer à notre place
		if r.Method == http.MethodPost && !memeSite(r) {
			http.Error(w, "Demande refusée.", http.StatusForbidden)
			return
		}
		suite.ServeHTTP(w, r)
	})
}

func local(adresse string) bool {
	nom, _, err := net.SplitHostPort(adresse)
	if err != nil {
		nom = adresse
	}
	return nom == "localhost" || nom == "127.0.0.1" || nom == "::1"
}

func memeSite(r *http.Request) bool {
	origine := r.Header.Get("Origin")
	return origine == "" || strings.TrimPrefix(origine, "http://") == r.Host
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
