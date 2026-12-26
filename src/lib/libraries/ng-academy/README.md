# Ng academy characters

The three sprites at the top of the editor's sprite library. They are bundled
with the editor (not fetched from the Scratch CDN) and tagged as `people`
(students) or `animals` (owl).

| Sprite | File | Size | Notes |
| --- | --- | --- | --- |
| طالبة (girl) | `girl.png` | 125×400 | full body, pink polo |
| طالب (boy) | `boy.png` | 124×400 | full body, yellow tee with the academy badge |
| بومة (owl) | `owl.png` | 325×400 | the academy mascot, also the default sprite |

All costumes are PNGs at `bitmapResolution: 2`, so a 400px tall costume is a
200 unit tall sprite at 100% size. The `*-icon.png` files are 256×256 library
thumbnails (a portrait crop of each character).

## Regenerating

The PNGs are cut from the original character sheets (girl sheet, boy sheet and
owl mascot). The source art is not kept in this folder; if a costume is edited:

1. Replace the PNG and update its MD5 in `assets.js` and `index.js` (the
   `assetId` and `md5ext` must match the new file).
2. Keep `rotationCenterX/Y` at half the image width/height.
3. The owl is also the default sprite: update `OWL_ASSET_ID`, `OWL_WIDTH` and
   `OWL_HEIGHT` in `src/lib/default-project/owl-data.js` to the same values.
