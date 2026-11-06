# KI für meinen Betrieb – Website

Statische Website (HTML, CSS, Vanilla-JavaScript). Kein Framework, kein Build-Schritt, keine Kosten.

## Ordnerstruktur

```
index.html            Startseite (alle Abschnitte, Texte direkt hier ändern)
ablauf.html           Ablauf-Seite: sieben Schritte der Zusammenarbeit
impressum.html        Impressum (Platzhalter ausfüllen!)
datenschutz.html      Datenschutzerklärung (Entwurf, Platzhalter ausfüllen!)
404.html              Fehlerseite
CNAME                 Domain für GitHub Pages (ki-für-meinen-betrieb.de in Punycode)
.nojekyll             sorgt dafür, dass GitHub die Dateien unverändert ausliefert
robots.txt, sitemap.xml
assets/css/style.css  Gestaltung – Farben ganz oben unter „Design-Variablen“
assets/js/main.js     Menü, Scroll-Effekte, Kontaktformular (E-Mail-Adresse oben im Code)
assets/js/demos.js    Die vier Demo-Gespräche – Texte im Objekt DEMOS ändern
assets/fonts/         Schrift Inter, lokal eingebunden (kein Google Fonts → DSGVO-freundlich)
assets/img/           logo-mark.svg, favicon.svg, apple-touch-icon.png, og-image.png (Vorschaubild beim Teilen)
```

## Vor dem Livegang ausfüllen

Alle Stellen sind auf der Seite **gelb markiert** (CSS-Klasse `placeholder`). Suche im Code nach `placeholder` bzw. `PLATZHALTER`:

- `impressum.html`: Name, Anschrift, Telefon, Umsatzsteuer/Kleinunternehmer, ggf. GbR mit beiden Gesellschaftern
- `datenschutz.html`: Name/Anschrift, Hoster, Aufsichtsbehörde, Datum
- `index.html`: Preise (FAQ), Einrichtungsdauer (2×), Vertragslaufzeit, Telefonnummer
- Logo: Bildmarke in `assets/img/logo-mark.svg` (gleich wie `favicon.svg`), Entwurf in Figma „KI für meinen Betrieb – Logo“.

## Lokal ansehen

`index.html` doppelklicken – fertig. (Alles läuft im Browser.)

## Veröffentlichen mit GitHub Pages (kostenlos)

1. Auf github.com (Konto `nightsck`) ein neues Repository anlegen, z. B. `ki-fuer-meinen-betrieb`, öffentlich.
2. „Add file → Upload files“ → den **Inhalt** dieses Ordners hineinziehen (nicht den Ordner selbst, `index.html` muss oben liegen) → „Commit changes“.
   Hinweis: Die Datei `.nojekyll` ist unter Windows evtl. ausgeblendet – sie ist nicht zwingend nötig.
3. Repository → **Settings → Pages** → Source: „Deploy from a branch“, Branch `main`, Ordner `/ (root)` → Save.
4. Nach ca. 1 Minute ist die Seite unter `https://nightsck.github.io/ki-fuer-meinen-betrieb/` erreichbar. Das ist die Testadresse.

### Eigene Domain ki-für-meinen-betrieb.de (bei checkdomains)

Die Domain enthält ein „ü“. Technisch heißt sie deshalb **`xn--ki-fr-meinen-betrieb-sec.de`** – diese Schreibweise überall in DNS und GitHub verwenden.

1. Bei **checkdomains** einloggen → Domain → **DNS-Einstellungen / DNS-Records**.
2. **Wichtig: Die vorhandenen MX-Einträge (und SPF/TXT) für das E-Mail-Postfach NICHT löschen** – sonst funktioniert die E-Mail-Adresse der Domain nicht mehr. Nur die Einträge für die Website ändern.
3. Für die Hauptdomain (`@`) bestehende A-Einträge ersetzen durch diese vier A-Einträge:
   ```
   185.199.108.153
   185.199.109.153
   185.199.110.153
   185.199.111.153
   ```
4. Für `www` einen CNAME-Eintrag auf `nightsck.github.io` setzen (vorhandenen A-/CNAME-Eintrag für www ersetzen).
5. In GitHub → Settings → Pages → „Custom domain“: `xn--ki-fr-meinen-betrieb-sec.de` eintragen → Save. (Die Datei `CNAME` im Ordner enthält das bereits.)
6. Warten, bis DNS greift (meist 15 Min. bis wenige Stunden), dann **„Enforce HTTPS“** anhaken.

Alternative: Cloudflare Pages (gleiches Prinzip). Dafür müsste aber die Domain auf Cloudflare-Nameserver umziehen und die E-Mail-Einträge dort neu angelegt werden – daher für den Anfang GitHub Pages empfohlen.

## Später sinnvoll

- Kontaktformular läuft über den Worker `primedetailing-chat` (`/api/kontakt`, Mail über Brevo). Empfänger: Variable `KONTAKT_MAIL` am Worker (Standard Gmail).
- Echten Kundenchat-Bot der Demo-Werkstatt auf der Seite einbinden.
- Impressum und Datenschutz rechtlich prüfen lassen.
