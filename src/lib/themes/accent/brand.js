/**
 * Ng academy brand accent.
 *
 * Palette (extracted from the academy posters):
 *   sky blue    #00A9E6
 *   deep blue   #075FAD
 *   sunny yellow #FFD91F (small accents only, see menu-bar.css)
 *
 * This is the default accent, so first-time visitors get the academy look.
 * The accent only owns accent-colored UI chrome; block category colors are
 * defined separately in ./blocks/three.js so categories stay distinguishable.
 */
const SKY_BLUE = '#00A9E6';
const DEEP_BLUE = '#075FAD';

const guiColors = {
    // Buttons, checkboxes, links & other "primary" chrome
    'motion-primary': SKY_BLUE,
    'motion-primary-transparent': 'rgba(0, 169, 230, 0.9)',
    'motion-tertiary': DEEP_BLUE,

    // Note: looks-secondary (selected tabs, icon strokes, paint accents) is
    // owned by the GUI light/dark themes so it can switch to a readable light
    // blue when the user enables dark mode.

    'drop-highlight': '#7FD8F7',

    // Menu bar: sky blue with white text, per the brand guide.
    'menu-bar-background': SKY_BLUE,
    'menu-bar-background-image': 'none',
    'menu-bar-foreground': '#FFFFFF'
};

const blockColors = {
    checkboxActiveBackground: SKY_BLUE,
    checkboxActiveBorder: DEEP_BLUE
};

export {
    guiColors,
    blockColors
};
