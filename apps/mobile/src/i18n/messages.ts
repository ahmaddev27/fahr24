export const LOCALES = ['de', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'de';

export const messages = {
  de: {
    app: { name: 'Fahr24', tagline: 'Taxi und Mitfahrdienste vergleichen' },
    home: {
      title: 'Willkommen bei Fahr24',
      intro: 'Vergleiche Preise und Wartezeiten für Berlin und München.',
      openSettings: 'Einstellungen',
    },
    settings: {
      title: 'Einstellungen',
      language: 'Sprache',
      apiUrl: 'API-Adresse',
    },
    languages: { de: 'Deutsch', en: 'English' },
  },
  en: {
    app: { name: 'Fahr24', tagline: 'Compare taxi and ride-hailing options' },
    home: {
      title: 'Welcome to Fahr24',
      intro: 'Compare prices and pickup times for Berlin and Munich.',
      openSettings: 'Settings',
    },
    settings: {
      title: 'Settings',
      language: 'Language',
      apiUrl: 'API address',
    },
    languages: { de: 'Deutsch', en: 'English' },
  },
} as const;
