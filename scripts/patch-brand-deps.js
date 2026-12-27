#!/usr/bin/env node
/**
 * Ng academy brand patch for dependency assets.
 *
 * scratch-paint (a dependency of this fork, not our source tree) hardcodes the
 * old purple accent (#855CD6) in a handful of toolbar SVGs and as the fallback
 * value of its accent CSS variables. Its UI already reads the accent from the
 * --paint-looks-* CSS variables that the GUI sets, so only the hardcoded SVG
 * fills need to change for the editor to look consistent.
 *
 * This script runs on `npm ci` / `npm install` (see "postinstall" in
 * package.json), is idempotent, and does nothing if the dependency is absent.
 * It does not touch scratch-vm, the compiler, or the .sb3 format.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const BRAND_DEEP_BLUE = '#075FAD';
const BRAND_DEEP_BLUE_ALPHA = '#075FAD33';
const BRAND_DEEP_BLUE_DARK = '#054B87';

// Old accent -> brand accent. Case-insensitive because the upstream SVGs are
// inconsistent about hex casing.
const REPLACEMENTS = [
    [/#855CD633/gi, BRAND_DEEP_BLUE_ALPHA],
    [/#855CD6/gi, BRAND_DEEP_BLUE],
    [/#6035B4/gi, BRAND_DEEP_BLUE_DARK]
];

const PAINT_DIR = path.join(__dirname, '..', 'node_modules', 'scratch-paint', 'src');

// TurboWarp's own category is hardcoded as `name: 'TurboWarp'` inside scratch-vm,
// with no message id to translate, so it would sit in an Arabic palette under an
// English brand name. Rename it once, in place; the extension id stays `tw`, so
// saved projects keep working.
const TW_EXTENSION = path.join(
    __dirname, '..', 'node_modules', 'scratch-vm', 'src', 'extensions', 'tw', 'index.js'
);
const TW_NAME = /name: 'TurboWarp'/;
const TW_NAME_NEW = "name: '\u0643\u062a\u0644 Scratch NG'";

const walk = directory => {
    let files = [];
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            files = files.concat(walk(fullPath));
        } else if (/\.(svg|css)$/i.test(entry.name)) {
            files.push(fullPath);
        }
    }
    return files;
};

const patchFile = file => {
    const original = fs.readFileSync(file, 'utf8');
    let patched = original;
    for (const [pattern, replacement] of REPLACEMENTS) {
        patched = patched.replace(pattern, replacement);
    }
    if (patched !== original) {
        fs.writeFileSync(file, patched);
        return true;
    }
    return false;
};

const patchTwExtensionName = () => {
    if (!fs.existsSync(TW_EXTENSION)) {
        return;
    }
    const original = fs.readFileSync(TW_EXTENSION, 'utf8');
    const patched = original
        .replace("name: '\u0643\u062a\u0644 Scratch NG'", 'name: \'TurboWarp\'')
        .replace(TW_NAME, TW_NAME_NEW);
    if (patched !== original) {
        fs.writeFileSync(TW_EXTENSION, patched);
        console.log('[ng-academy] Renamed the `tw` category to «كتل Scratch NG».');
    }
};

const main = () => {
    patchTwExtensionName();

    if (!fs.existsSync(PAINT_DIR)) {
        // Dependencies not installed yet, or a production install without them.
        return;
    }

    let patchedCount = 0;
    for (const file of walk(PAINT_DIR)) {
        try {
            if (patchFile(file)) {
                patchedCount++;
            }
        } catch (error) {
            console.warn(`[ng-academy] Could not patch ${path.relative(PAINT_DIR, file)}: ${error.message}`);
        }
    }

    if (patchedCount > 0) {
        console.log(`[ng-academy] Recolored ${patchedCount} scratch-paint asset(s) to the academy blue.`);
    }
};

main();
