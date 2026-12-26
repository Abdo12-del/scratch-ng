const guiColors = {
    'color-scheme': 'light',

    /* Ng academy: white surfaces with soft sky-blue tints */
    'ui-primary': 'hsla(197, 100%, 96%, 1)', /* #EBFAFF */
    'ui-secondary': 'hsla(197, 90%, 97%, 1)', /* #F2FBFF */
    'ui-tertiary': 'hsla(197, 60%, 91%, 1)', /* #D8F1FA */

    'ui-modal-overlay': 'hsla(206, 92%, 20%, 0.55)', /* deep blue scrim, keeps focus */
    'ui-modal-background': 'hsla(0, 100%, 100%, 1)', /* #FFFFFF */
    'ui-modal-foreground': 'hsla(206, 92%, 35%, 1)', /* #075FAD */
    'ui-modal-header-background': 'var(--looks-secondary)',
    'ui-modal-header-foreground': 'hsla(0, 100%, 100%, 1)', /* #FFFFFF */

    'ui-white': 'hsla(0, 100%, 100%, 1)', /* #FFFFFF */
    'ui-white-dim': 'hsla(0, 100%, 100%, 0.75)', /* 25% transparent version of ui-white */
    'ui-white-transparent': 'hsla(0, 100%, 100%, 0.25)', /* 25% transparent version of ui-white */
    'ui-transparent': 'hsla(0, 100%, 100%, 0)', /* 25% transparent version of ui-white */

    'ui-black-transparent': 'hsla(206, 92%, 35%, 0.18)', /* 18% transparent version of deep blue */

    'text-primary': 'hsla(206, 92%, 35%, 1)', /* #075FAD deep blue brand text */
    'text-primary-transparent': 'hsla(206, 92%, 35%, 0.75)',

    /* Ng academy brand blues */
    'motion-primary': 'hsla(196, 100%, 45%, 1)', /* #00A9E6 sky blue */
    'motion-primary-transparent': 'hsla(196, 100%, 45%, 0.9)', /* 90% transparent version of motion-primary */
    'motion-tertiary': 'hsla(206, 92%, 35%, 1)', /* #075FAD deep blue */

    'looks-secondary': 'hsla(206, 92%, 35%, 1)', /* #075FAD */
    'looks-transparent': 'hsla(206, 92%, 35%, 0.35)', /* 35% transparent version of looks-secondary */
    'looks-light-transparent': 'hsla(206, 92%, 35%, 0.15)', /* 15% transparent version of looks-secondary */
    'looks-secondary-dark': 'hsla(206, 92%, 28%, 1)', /* #054B87 */

    'red-primary': 'hsla(20, 100%, 55%, 1)', /* #FF661A */
    'red-tertiary': 'hsla(20, 100%, 45%, 1)', /* #E64D00 */

    'sound-primary': 'hsla(300, 53%, 60%, 1)', /* #CF63CF */
    'sound-tertiary': 'hsla(300, 48%, 50%, 1)', /* #BD42BD */

    'control-primary': 'hsla(38, 100%, 55%, 1)', /* #FFAB19 */

    'data-primary': 'hsla(30, 100%, 55%, 1)', /* #FF8C1A */

    'pen-primary': 'hsla(163, 85%, 40%, 1)', /* #0FBD8C */
    'pen-transparent': 'hsla(163, 85%, 40%, 0.25)', /* #0FBD8C */
    'pen-tertiary': 'hsla(163, 86%, 30%, 1)', /* #0B8E69 */

    'error-primary': 'hsla(30, 100%, 55%, 1)', /* #FF8C1A */
    'error-light': 'hsla(30, 100%, 70%, 1)', /* #FFB366 */
    'error-transparent': 'hsla(30, 100%, 55%, 0.25)', /* #FF8C1A */

    'extensions-primary': 'hsla(163, 85%, 40%, 1)', /* #0FBD8C */
    'extensions-tertiary': 'hsla(163, 85%, 30%, 1)', /* #0B8E69 */
    'extensions-transparent': 'hsla(163, 85%, 40%, 0.35)', /* 35% transparent version of extensions-primary */
    'extensions-light': 'hsla(163, 57%, 85%, 1)', /* opaque version of extensions-transparent, on white bg */

    'drop-highlight': 'hsla(196, 90%, 74%, 1)', /* lighter than motion-primary, #7FD8F7 */

    'menu-bar-background': 'var(--looks-secondary)',
    'menu-bar-background-image': 'none',
    'menu-bar-foreground': '#ffffff',

    'brand-sky-blue': '#00A9E6',
    'brand-deep-blue': '#075FAD',
    'brand-sunny-yellow': '#FFD91F',

    'assets-background': '#ffffff',

    'input-background': '#ffffff',

    'popover-background': '#ffffff',

    'shadow': 'hsla(206, 92%, 30%, 0.16)', /* soft blue shadow */

    'badge-background': '#FFF6CC', /* sunny yellow accent */
    'badge-border': '#FFD91F',

    'fullscreen-background': '#ffffff',
    'fullscreen-accent': '#E8F7FD',

    'page-background': '#ffffff',
    'page-foreground': '#075FAD',

    'project-title-inactive': 'var(--ui-white-transparent)',
    'project-title-hover': '#ffffff7f',

    'link-color': '#075FAD',

    'filter-icon-black': 'none',
    'filter-icon-gray': 'grayscale(100%)',
    'filter-icon-white': 'none',

    'paint-ui-pane-border': 'var(--ui-black-transparent)',
    'paint-text-primary': 'var(--text-primary)',
    'paint-form-border': 'var(--ui-black-transparent)',
    'paint-looks-secondary': 'var(--looks-secondary)',
    'paint-looks-transparent': 'var(--looks-transparent)',
    'paint-input-background': 'var(--input-background)',
    'paint-popover-background': 'var(--popover-background)',
    'paint-filter-icon-gray': 'none'
};

const blockColors = {};

export {
    guiColors,
    blockColors
};
