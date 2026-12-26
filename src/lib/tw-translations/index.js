import twTranslations from './generated-translations.json';
// Ng academy: Arabic strings for menu/settings labels that upstream TurboWarp
// has not translated yet, so the Arabic-first UI does not fall back to English.
import academyArabic from './academy-ar.json';

const addAdditionalTranslations = editorMessages => {
    for (const locale of Object.keys(editorMessages)) {
        const toMixIn = twTranslations[locale.toLowerCase()];
        if (toMixIn) {
            Object.assign(editorMessages[locale], toMixIn);
        }
    }

    // We reuse our `es` translations for `es-419` instead of maintaining separate translations.
    Object.assign(editorMessages['es-419'], twTranslations.es);

    // Academy overrides for Arabic (applied last so they win).
    if (editorMessages.ar) {
        Object.assign(editorMessages.ar, academyArabic);
    }
};

export default addAdditionalTranslations;
