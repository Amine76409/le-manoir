package serveur

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"
)

// identifiant lit le cookie du joueur, ou en crée un nouveau
func identifiant(w http.ResponseWriter, r *http.Request) string {
	cookie, err := r.Cookie("manoir")
	if err == nil && len(cookie.Value) == 32 {
		if _, err := hex.DecodeString(cookie.Value); err == nil {
			return cookie.Value
		}
	}

	hasard := make([]byte, 16)
	rand.Read(hasard)
	id := hex.EncodeToString(hasard)
	http.SetCookie(w, &http.Cookie{
		Name: "manoir", Value: id, Path: "/", MaxAge: 365 * 24 * 3600,
		HttpOnly: true, SameSite: http.SameSiteStrictMode,
	})
	return id
}
