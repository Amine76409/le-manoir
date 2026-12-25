package serveur

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"

	"manoir/stockage"
)

type visiteur struct {
	t      *testing.T
	client *http.Client
	site   string
}

// ouvrirSite lance le vrai site avec une sauvegarde vide
func ouvrirSite(t *testing.T) visiteur {
	coffre, err := stockage.Ouvrir(filepath.Join(t.TempDir(), "m.json"))
	if err != nil {
		t.Fatal(err)
	}
	pages := fstest.MapFS{"index.html": {Data: []byte("<h1>Le Manoir</h1>")}, "js/main.js": {Data: []byte("1")}, "vendor/three.js": {Data: []byte("1")}}
	s := httptest.NewServer(Nouveau(coffre, pages))
	t.Cleanup(s.Close)
	pot, _ := cookiejar.New(nil)
	return visiteur{t, &http.Client{Jar: pot}, s.URL}
}

func (v visiteur) demander(methode, adresse, corps string) (int, Reponse, string) {
	v.t.Helper()
	r, _ := http.NewRequest(methode, v.site+adresse, strings.NewReader(corps))
	rep, err := v.client.Do(r)
	if err != nil {
		v.t.Fatal(err)
	}
	defer rep.Body.Close()
	texte, _ := io.ReadAll(rep.Body)
	var resultat Reponse
	json.Unmarshal(texte, &resultat)
	return rep.StatusCode, resultat, string(texte)
}

func TestUnePartieEntiere(t *testing.T) {
	v := ouvrirSite(t)
	v.demander("POST", "/api/pseudo", `{"nom":"  Amine  "}`)
	code, rep, texte := v.demander("POST", "/api/partie", `{"mode":"duel","mot":"chat"}`)
	if code != 200 || rep.Pseudo != "Amine" || rep.Partie.Bougies != 6 {
		t.Fatalf("%d %s", code, texte)
	}
	if strings.Contains(texte, `"chat"`) {
		t.Error("le mot secret est dans la réponse")
	}
	for _, l := range []string{"c", "h", "a"} {
		v.demander("POST", "/api/lettre", `{"lettre":"`+l+`"}`)
	}
	_, rep, _ = v.demander("POST", "/api/lettre", `{"lettre":"t"}`)
	if rep.Partie.Statut != "victoire" || rep.Stats.Victoires != 1 || len(rep.Nouveaux) == 0 {
		t.Errorf("la victoire n'est pas comptée : %+v", rep)
	}
	// rejouer après la fin ne doit pas compter deux fois
	code, _, _ = v.demander("POST", "/api/lettre", `{"lettre":"z"}`)
	if code != 409 {
		t.Errorf("la partie est finie : %d", code)
	}
	_, rep, _ = v.demander("POST", "/api/fermer", "{}")
	if rep.Partie != nil || rep.Stats.Parties != 1 {
		t.Error("la partie doit être rangée et comptée une fois")
	}
}

func TestMotDuJourUneFois(t *testing.T) {
	v := ouvrirSite(t)
	if code, _, _ := v.demander("POST", "/api/partie", `{"mode":"jour"}`); code != 200 {
		t.Fatal("le mot du jour doit marcher")
	}
	if code, rep, _ := v.demander("POST", "/api/partie", `{"mode":"jour"}`); code != 409 || rep.Partie != nil {
		t.Error("une seule fois par jour")
	}
}

func TestDemandesRefusees(t *testing.T) {
	v := ouvrirSite(t)
	for _, cas := range []struct {
		adresse, corps string
		code           int
	}{
		{"/api/lettre", `{"lettre":"a"}`, 409}, // aucune partie
		{"/api/partie", `{"mode":"rien"}`, 409},
		{"/api/partie", `{"mode":"duel","mot":"<b>"}`, 409},
		{"/api/pseudo", `{"nom":"a"}`, 400},
		{"/api/pseudo", `pas du json`, 400},
		{"/api/pseudo", `{"nom":"` + strings.Repeat("a", 9000) + `"}`, 400},
	} {
		if code, _, _ := v.demander("POST", cas.adresse, cas.corps); code != cas.code {
			t.Errorf("%s %.30s : %d au lieu de %d", cas.adresse, cas.corps, code, cas.code)
		}
	}
}

func TestSecurite(t *testing.T) {
	v := ouvrirSite(t)
	r, _ := http.NewRequest("POST", v.site+"/api/partie", strings.NewReader(`{"mode":"nuit"}`))
	r.Header.Set("Origin", "https://mechant.example")
	if rep, _ := v.client.Do(r); rep.StatusCode != 403 {
		t.Error("un autre site ne doit pas pouvoir jouer")
	}
	r, _ = http.NewRequest("GET", v.site+"/", nil)
	r.Host = "mechant.example"
	if rep, _ := v.client.Do(r); rep.StatusCode != 403 {
		t.Error("seul cet ordinateur peut entrer")
	}
	rep, _ := v.client.Get(v.site + "/js/main.js")
	if !strings.HasPrefix(rep.Header.Get("Content-Type"), "text/javascript") {
		t.Error("mauvais type pour le JavaScript :", rep.Header.Get("Content-Type"))
	}
	if rep.Header.Get("Content-Security-Policy") == "" {
		t.Error("il manque la règle de sécurité")
	}
}

func TestDeuxJoueurs(t *testing.T) {
	v := ouvrirSite(t)
	v.demander("POST", "/api/partie", `{"mode":"nuit"}`)
	pot, _ := cookiejar.New(nil)
	autre := visiteur{t, &http.Client{Jar: pot}, v.site}
	if _, rep, _ := autre.demander("GET", "/api/etat", ""); rep.Partie != nil {
		t.Error("chaque joueur a sa partie")
	}
}

func TestScoresCSV(t *testing.T) {
	v := ouvrirSite(t)
	v.demander("POST", "/api/pseudo", `{"nom":"=A1+A2"}`)
	v.demander("POST", "/api/partie", `{"mode":"nuit"}`)
	for c := 'a'; c <= 'z'; c++ {
		v.demander("POST", "/api/lettre", `{"lettre":"`+string(c)+`"}`)
	}
	_, _, texte := v.demander("GET", "/scores.csv", "")
	if !strings.Contains(texte, "pseudo;points") || strings.Contains(texte, "\n=A1") {
		t.Errorf("mauvais fichier : %q", texte)
	}
}

func TestCache(t *testing.T) {
	v := ouvrirSite(t)
	for adresse, attendu := range map[string]string{"/vendor/three.js": "max-age=86400", "/js/main.js": "no-cache", "/api/etat": "no-cache"} {
		rep, err := v.client.Get(v.site + adresse)
		if err != nil {
			t.Fatal(err)
		}
		rep.Body.Close()
		if recu := rep.Header.Get("Cache-Control"); recu != attendu && rep.StatusCode == 200 {
			t.Errorf("%s : %q au lieu de %q", adresse, recu, attendu)
		}
	}
}
