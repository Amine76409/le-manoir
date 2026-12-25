package jeu

import "testing"

func TestSimplifier(t *testing.T) {
	for texte, attendu := range map[string]string{
		"fantôme": "fantome", "ÉLÉPHANT": "elephant", "Pare-Feu": "parefeu", "mot de passe": "motdepasse",
		"garçon": "garcon", "œuf": "oeuf", "": "", "123": "",
	} {
		if resultat := Simplifier(texte); resultat != attendu {
			t.Errorf("Simplifier(%q) = %q au lieu de %q", texte, resultat, attendu)
		}
	}
}

func TestMotDuelValide(t *testing.T) {
	for mot, bon := range map[string]bool{
		"Père Noël": true, "arc-en-ciel": true, "chat": true, "": false, "ab": false,
		"<script>": false, "abc123": false, "anticonstitutionnellement": false,
	} {
		if (MotDuelValide(mot) == "") != bon {
			t.Errorf("MotDuelValide(%q) devrait donner %v", mot, bon)
		}
	}
}
