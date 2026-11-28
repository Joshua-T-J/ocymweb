/** Each news post is written in exactly one language. Kept free of zod so the browser can use it. */
export const NEWS_LANGUAGES = ['en', 'ml'] as const;
export type NewsLanguage = (typeof NEWS_LANGUAGES)[number];

/** Shown to visitors; each label is written in its own language. */
export const NEWS_LANGUAGE_LABELS: Record<NewsLanguage, string> = {
  en: 'English',
  ml: 'മലയാളം',
};
