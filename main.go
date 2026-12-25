package main

import (
	"context"
	"embed"
	"errors"
	"flag"
	"fmt"
	"io/fs"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"runtime"
	"time"

	"manoir/serveur"
	"manoir/stockage"
)

// Les pages sont rangées dans le programme : un seul fichier suffit pour jouer
//
//go:embed web
var web embed.FS

func main() {
	port := flag.Int("port", 1313, "le port du site")
	fichier := flag.String("sauvegarde", "donnees/manoir.json", "le fichier de sauvegarde")
	silence := flag.Bool("sans-navigateur", false, "ne pas ouvrir le navigateur")
	flag.Parse()

	err := lancer(*port, *fichier, !*silence)
	if err != nil {
		fmt.Println("Erreur :", err)
		os.Exit(1)
	}
}

func lancer(port int, fichier string, navigateur bool) error {
	coffre, err := stockage.Ouvrir(fichier)
	if err != nil {
		return err
	}
	pages, err := fs.Sub(web, "web")
	if err != nil {
		return err
	}
	ecoute, err := serveur.Ecouter(port)
	if err != nil {
		return err
	}

	adresse := "http://" + ecoute.Addr().String()
	fmt.Println("Le manoir est ouvert :", adresse)
	fmt.Println("Pour le fermer : Ctrl + C")
	if navigateur {
		ouvrir(adresse)
	}

	site := &http.Server{Handler: serveur.Nouveau(coffre, pages), ReadTimeout: 10 * time.Second}
	go attendreFin(site)
	err = site.Serve(ecoute)
	if errors.Is(err, http.ErrServerClosed) {
		return nil // fermé normalement
	}
	return err
}

// attendreFin ferme le site proprement quand on tape Ctrl + C
func attendreFin(site *http.Server) {
	signaux := make(chan os.Signal, 1)
	signal.Notify(signaux, os.Interrupt)
	<-signaux
	fmt.Println("Les bougies s'éteignent. À bientôt !")
	limite, annuler := context.WithTimeout(context.Background(), 2*time.Second)
	defer annuler()
	if err := site.Shutdown(limite); err != nil {
		site.Close()
	}
}

// ouvrir lance le navigateur. Si ça ne marche pas, l'adresse est déjà affichée.
func ouvrir(adresse string) {
	var commande *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		commande = exec.Command("rundll32", "url.dll,FileProtocolHandler", adresse)
	case "darwin":
		commande = exec.Command("open", adresse)
	default:
		commande = exec.Command("xdg-open", adresse)
	}
	err := commande.Start()
	if err != nil {
		fmt.Println("Ouvre l'adresse dans ton navigateur.")
	}
}
