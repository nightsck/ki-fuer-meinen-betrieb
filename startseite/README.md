# Startseite mit 3D-Demo (Astro 7 · React 19 · Tailwind 4)

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # astro check (TypeScript strikt) + statischer Build nach dist/
npm run preview
```

Cloudflare Pages: Build-Befehl `npm run build`, Ausgabeordner `dist`.

## Aufbau
- `src/pages/index.astro` – Startseite; `<DemoStage client:visible branche="autohaus" />`
- `src/data/demoScenes.ts` – Website im Bildschirm + alle Chat-Szenen (neue Branchen hier ergänzen)
- `src/components/demo/DemoStage.tsx` – Insel: Tabs, Pause, Sichtbarkeit, Fallbacks; lädt three.js erst bei Sichtbarkeit
- `src/components/demo/Scene3D.tsx` – 3D-Szene (Laptop, Handy, Notizbuch, Licht, Post-Processing)
- `src/components/demo/BranchSite.tsx` – Autohaus-Website + Chat-Widget Sarah + Mauszeiger (echtes HTML)
- `src/components/demo/useDemoPlayer.ts` – Ablaufsteuerung (pausierbare Timer, sauberer Abbruch)
- `public/3d/` – Modell, HDRI, Fallback-Bilder, `CREDITS.md` · `public/draco/` – Draco-Decoder lokal

## Eigene Autofotos
Nach `public/demo/cars/` legen: `octavia.jpg`, `golf.jpg`, `corolla.jpg` (Querformat, ~1200×750). Beim Build erkannt; fehlende Fotos erscheinen als neutrale Fläche.

## Prüf-Parameter
- `?standbild=1|2|3` – Szene fest im Moment der Bestätigung (Screenshots, Fallback-Bild neu erzeugen)
- `?demo=2d` / `?demo=static` – Fallback ohne WebGL / reduzierte Bewegung erzwingen
- `?q=2|1|0|-1` – Qualitätsstufe erzwingen (2 = alles, 1 = ohne DOF, 0 = ohne Bloom, −1 = ohne Post-Processing)
