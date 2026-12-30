import type { Language } from '@repo/contracts';

export const DEFAULT_LANGUAGE: Language = 'en';

const OTHER_LANGUAGE: Record<Language, { value: Language; name: string }> = {
  en: { value: 'fr', name: 'French' },
  fr: { value: 'en', name: 'English' },
};

export const otherLanguage = (language: Language) => OTHER_LANGUAGE[language];
