# Ng academy characters

The three sprites at the top of the editor's sprite library. They are bundled
with the editor (not fetched from the Scratch CDN) and tagged as `people`
(students) or `animals` (owl).

| Sprite | File | Canvas | Costumes |
| --- | --- | --- | --- |
| طالبة (girl) | `girl.png` | 148×400 | فتاة (standing), تحية (wave), تشير (point), تفكر (think) |
| طالب (boy) | `boy.png` | 154×400 | ولد (standing), تحية (wave), ممتاز (thumbs up) |
| بومة (owl) | `owl.png` | 366×400 | بومة (standing), تحية (wave), تحلق (fly), تقرأ (read) |

All costumes of a character share the same canvas size and rotation center
(center of the canvas) and are aligned on the same feet baseline, so switching
costumes does not make the character jump. Costumes are PNGs at
`bitmapResolution: 2`, so a 400px tall costume is a 200 unit tall sprite at 100%.
The `*-icon.png` files are 256×256 library thumbnails (a portrait crop of each
character).

The extra poses were generated in the same art style as the supplied character
sheets. The boy's shirt print was replaced with the academy owl badge in every
costume.

## Regenerating

1. Replace/add a PNG, then update its MD5 in `assets.js` and `index.js` (the
   `assetId` and `md5ext` must match the new file).
2. Keep `rotationCenterX/Y` at half the canvas width/height.
3. The owl is also the default sprite: update `OWL_ASSET_ID`, `OWL_WIDTH` and
   `OWL_HEIGHT` in `src/lib/default-project/owl-data.js` to the same values.
