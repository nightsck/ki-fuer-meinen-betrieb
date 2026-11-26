/**
 * Daten der 3D-Demo: Website im Laptop-Bildschirm und die Chat-Szenen.
 *
 * Neue Branche ergänzen (z. B. Friseur, Handwerker, Gastro, Arztpraxis, Makler):
 * 1. Einen weiteren Eintrag in `DEMO_BRANCHEN` anlegen (gleicher Aufbau wie `autohaus`).
 * 2. Den Schlüssel in `BrancheKey` ergänzen.
 * 3. Auf der Seite `<DemoStage branche="friseur" client:visible />` verwenden.
 * Bilder kommen nach `public/demo/<ordner>/`. Fehlt ein Bild, zeigt die Seite eine neutrale Platzhalter-Fläche.
 */

export type BrancheKey = 'autohaus';

export interface Turn {
  /** Was der Kunde ins Eingabefeld tippt */
  user: string;
  /** Antwort des Bots (wird Wort für Wort geschrieben) */
  bot: string;
}

export interface DemoScene {
  id: string;
  /** Beschriftung des Tabs unter der Szene */
  label: string;
  /** Uhrzeit im Browser, im Chat und auf dem Handy (HH:MM) */
  time: string;
  /** Wochentag + Datum für den Sperrbildschirm des Handys */
  date: string;
  /** Nach Feierabend: Szene dunkler, Bildschirmlicht stärker */
  night?: boolean;
  turns: Turn[];
  confirm: { title: string; text: string };
}

export interface ListingItem {
  title: string;
  /** z. B. Baujahr · km · Kraftstoff · Getriebe */
  meta: string[];
  price: string;
  badge?: string;
  /** Pfad unter public/, z. B. /demo/cars/octavia.jpg */
  image: string;
  imageAlt: string;
}

export interface SiteConfig {
  name: string;
  /** Kurzzeichen fürs Logo */
  logoMark: string;
  domain: string;
  tabTitle: string;
  infoLeft: string;
  infoRight: string;
  nav: string[];
  navCta: string;
  hero: { kicker: string; title: string; lead: string; primary: string; secondary: string };
  listingTitle: string;
  listingLink: string;
  listing: ListingItem[];
  services: { title: string; text: string }[];
}

export interface BotConfig {
  name: string;
  initial: string;
  subtitle: string;
  greeting: string;
  chips: string[];
  placeholder: string;
  poweredBy: string;
  /** Absender der Push-Benachrichtigung auf dem Handy */
  notifySender: string;
}

export interface BrancheConfig {
  key: BrancheKey;
  site: SiteConfig;
  bot: BotConfig;
  scenes: DemoScene[];
  disclaimer: string;
}

export const DEMO_BRANCHEN: Record<BrancheKey, BrancheConfig> = {
  autohaus: {
    key: 'autohaus',
    site: {
      name: 'Autohaus Muster',
      logoMark: 'AM',
      domain: 'autohaus-muster.de',
      tabTitle: 'Autohaus Muster – Gebrauchtwagen',
      infoLeft: 'Mo–Fr 8–18 Uhr · Sa 9–13 Uhr',
      infoRight: 'Musterstraße 12 · 78000 Musterstadt',
      nav: ['Fahrzeuge', 'Werkstatt', 'Finanzierung', 'Über uns'],
      navCta: 'Termin buchen',
      hero: {
        kicker: 'Ihr Autohaus in Musterstadt seit 1987',
        title: 'Gebrauchtwagen mit Garantie. Werkstatt mit Herz.',
        lead: 'Über 80 geprüfte Fahrzeuge auf dem Hof, Meisterwerkstatt für alle Marken und Finanzierung ab 0 € Anzahlung.',
        primary: 'Fahrzeuge ansehen',
        secondary: 'Werkstatt-Termin',
      },
      listingTitle: 'Neu im Bestand',
      listingLink: 'Alle 84 Fahrzeuge',
      listing: [
        {
          title: 'Skoda Octavia Combi 2.0 TDI',
          meta: ['2022', '48.000 km', 'Diesel', 'Automatik'],
          price: '23.990 €',
          badge: 'Garantie',
          image: '/demo/cars/octavia.jpg',
          imageAlt: 'Skoda Octavia Combi, Seitenansicht',
        },
        {
          title: 'VW Golf 1.5 TSI Life',
          meta: ['2021', '36.500 km', 'Benzin', 'Schaltung'],
          price: '19.490 €',
          badge: 'Garantie',
          image: '/demo/cars/golf.jpg',
          imageAlt: 'VW Golf, Seitenansicht',
        },
        {
          title: 'Toyota Corolla Hybrid',
          meta: ['2023', '22.100 km', 'Hybrid', 'Automatik'],
          price: '24.750 €',
          badge: 'Garantie',
          image: '/demo/cars/corolla.jpg',
          imageAlt: 'Toyota Corolla Hybrid, Seitenansicht',
        },
      ],
      services: [
        { title: 'Inspektion & HU', text: 'Nach Herstellervorgaben, mit Mobilitätsgarantie.' },
        { title: 'Reifenservice', text: 'Räderwechsel, Einlagerung und Reifen aller Marken.' },
        { title: 'Inzahlungnahme', text: 'Faire Bewertung Ihres Fahrzeugs in 20 Minuten.' },
      ],
    },
    bot: {
      name: 'Sarah',
      initial: 'S',
      subtitle: 'KI-Assistent · antwortet sofort',
      greeting:
        'Hallo! Hier ist Sarah, Ihr persönlicher KI-Assistent von Autohaus Muster. Wie kann ich Ihnen helfen?',
      chips: ['Probefahrt', 'Werkstatt', 'Finanzierung'],
      placeholder: 'Nachricht schreiben …',
      poweredBy: 'Powered by ki-für-meinen-betrieb.de',
      notifySender: 'Sarah · Autohaus Muster',
    },
    scenes: [
      {
        id: 'probefahrt',
        label: 'Probefahrt buchen',
        time: '14:12',
        date: 'Donnerstag, 12. März',
        turns: [
          {
            user: 'Kann ich am Samstag den Octavia Kombi probefahren?',
            bot: 'Sehr gern! Der Skoda Octavia Combi (2022, 48.000 km) steht bei uns auf dem Hof. Am Samstag hätte ich 10:00 oder 11:30 Uhr frei. Was passt Ihnen besser?',
          },
          {
            user: '11:30 passt super',
            bot: 'Perfekt, ich habe Sie für Samstag um 11:30 Uhr eingetragen. Bitte bringen Sie Ihren Führerschein mit.',
          },
        ],
        confirm: { title: 'Probefahrt bestätigt', text: 'Sa · 11:30 Uhr · Octavia Combi' },
      },
      {
        id: 'werkstatt',
        label: 'Werkstatt-Anfrage',
        time: '09:41',
        date: 'Montag, 16. März',
        turns: [
          {
            user: 'Was kostet bei euch ein Räderwechsel?',
            bot: 'Ein Räderwechsel kostet bei uns 39 €, mit Einlagerung 69 € pro Saison. Soll ich Ihnen einen Termin vorschlagen?',
          },
          {
            user: 'Ja, gern nächste Woche vormittags',
            bot: 'Ich hätte Dienstag um 8:00 Uhr oder Donnerstag um 9:30 Uhr frei. Die Werkstatt bestätigt Ihnen den Termin per E-Mail.',
          },
        ],
        confirm: { title: 'Terminanfrage eingegangen', text: 'Räderwechsel · Di 8:00 oder Do 9:30' },
      },
      {
        id: 'feierabend',
        label: 'Nach Feierabend',
        time: '22:47',
        date: 'Mittwoch, 18. März',
        night: true,
        turns: [
          {
            user: 'Mein Auto quietscht seit heute beim Bremsen',
            bot: 'Das sollten wir uns schnell anschauen. Das Team ist gerade nicht im Haus, aber ich nehme Ihr Anliegen auf. Unter welcher Nummer erreichen wir Sie morgen früh?',
          },
          {
            user: '0170 1234567',
            bot: 'Danke! Das Werkstatt-Team ruft Sie morgen ab 7:30 Uhr zurück. Bis dahin bitte vorsichtig fahren.',
          },
        ],
        confirm: { title: 'Rückruf angelegt', text: 'Dringlichkeit hoch · Bremsen' },
      },
    ],
    disclaimer:
      'Beispielinhalte: Autohaus Muster ist ein ausgedachter Betrieb, Fahrzeuge, Preise und Termine sind erfunden.',
  },
};
