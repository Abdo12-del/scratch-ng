/**
 * @fileoverview
 * Tiny bridge between webpack's permissive import rules and what Node.js wants.
 */

import {registerHooks} from 'node:module';

registerHooks({
    resolve (specifier, context, nextResolve) {
        let result;
        try {
            result = nextResolve(specifier, context);
        } catch (e) {
            // scratch-vm is written for webpack, which resolves extensionless
            // files: `scratch-vm/src/extension-support/block-type` and friends.
            if (e.code !== 'ERR_MODULE_NOT_FOUND' || !/^(\.{1,2}\/|[\w@])/.test(specifier) ||
                /\.(js|mjs|cjs|json|svg|png)$/.test(specifier)) {
                throw e;
            }
            result = nextResolve(`${specifier}.js`, context);
        }
        if (result.url.endsWith('.json')) {
            result = {
                ...result,
                importAttributes: {
                    ...result.importAttributes,
                    type: 'json'
                }
            };
        }
        return result;
    },
    load (url, context, nextLoad) {
        // Webpack turns image and SVG imports into URLs; Node has nothing to run,
        // so the extension modules that import their category icon get an empty
        // string and stay importable in tests.
        if (/\.(svg|png|jpe?g|gif)$/i.test(new URL(url).pathname)) {
            return {
                format: 'module',
                shortCircuit: true,
                source: 'export default \'\';'
            };
        }
        return nextLoad(url, context);
    }
});
