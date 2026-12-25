// The few things the game page needs to know about its surroundings.
export type Lang = 'de' | 'en';
const HOME = 'https://juliussidon.com';
export const ROUTES = {
  home: { de: `${HOME}/`, en: `${HOME}/en/` },
  imprint: { de: `${HOME}/impressum/`, en: `${HOME}/en/legal-notice/` },
  privacy: { de: `${HOME}/datenschutz/`, en: `${HOME}/en/privacy/` },
  game: { de: '/spiele/bunny-brain/', en: '/en/games/bunny-brain/' },
} as const;
export const UI = {
  de: { back: 'Julius Sidon', imprint: 'Impressum', privacy: 'Datenschutz', switchLang: 'EN', switchLangLabel: 'Switch to English' },
  en: { back: 'Julius Sidon', imprint: 'Legal notice', privacy: 'Privacy', switchLang: 'DE', switchLangLabel: 'Auf Deutsch wechseln' },
} as const;
