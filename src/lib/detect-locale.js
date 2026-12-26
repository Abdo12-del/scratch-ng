/**
 * @fileoverview
 * Utility function to detect locale from the browser setting or paramenter on the URL.
 */

import queryString from 'query-string';

// tw: read language from localStorage
export const LANGUAGE_KEY = 'tw:language';

// Ng academy is an Arabic-first academy. Arabic is the default editor language;
// an explicit language choice (stored or in the URL) always wins.
export const DEFAULT_LOCALE = 'ar';

/**
 * look for language setting in the browser. Check against supported locales.
 * If there's a parameter in the URL, override the browser setting
 * @param {Array.string} supportedLocales An array of supported locale codes.
 * @return {string} the preferred locale
 */
const detectLocale = supportedLocales => {
    // tw: read language from localStorage
    try {
        const storedLanguage = localStorage.getItem(LANGUAGE_KEY);
        if (storedLanguage && supportedLocales.includes(storedLanguage)) {
            return storedLanguage;
        }
    } catch (e) { /* ignore */ }

    let locale = DEFAULT_LOCALE;
    let browserLocale = window.navigator.userLanguage || window.navigator.language;
    browserLocale = browserLocale.toLowerCase();
    // Try to set locale from browserLocale. English is intentionally not
    // treated as a preference: the academy default (Arabic) is used instead,
    // and anyone can switch language from Settings > Language.
    const browserCandidates = [browserLocale, browserLocale.split('-')[0]];
    const browserMatch = browserCandidates.find(candidate => (
        candidate !== 'en' && supportedLocales.includes(candidate)
    ));
    if (browserMatch) {
        locale = browserMatch;
    }

    const queryParams = queryString.parse(location.search);
    // Flatten potential arrays and remove falsy values
    const potentialLocales = [].concat(queryParams.locale, queryParams.lang).filter(l => l);
    if (!potentialLocales.length) {
        return locale;
    }

    const urlLocale = potentialLocales[0].toLowerCase();
    if (supportedLocales.includes(urlLocale)) {
        return urlLocale;
    }

    return locale;
};

export {
    detectLocale
};
