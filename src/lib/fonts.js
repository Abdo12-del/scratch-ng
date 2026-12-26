/**
 * Ng academy typography.
 *
 * Cairo is an open source (OFL) Arabic + Latin typeface from the Google Fonts
 * family. It is self-hosted through the @fontsource/cairo package so the
 * editor keeps working offline and never makes a request to Google.
 *
 * Weights: 400 body, 600 UI labels, 700/800 headings and the academy wordmark.
 * Every weight ships the Arabic and Latin subsets, so one font stack works for
 * both languages.
 */
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';

// The stack used across the editor (also referenced in CSS).
const FONT_FAMILY = '"Cairo", "Helvetica Neue", Helvetica, Arial, sans-serif';

export {
    FONT_FAMILY
};
