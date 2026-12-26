The default sprite is the Ng academy owl, at 2x resolution: 400px tall, which is
a 200 unit tall sprite at 100% size.

The owl PNG itself lives in `src/lib/libraries/ng-academy/owl.png`; the project
JSON references it by MD5 (`owl-data.js`) and the storage wrapper serves it from
the bundle. If the image is edited, update the MD5 in `owl-data.js` (and the
costume entry in `project-data.js`) to match.

If `override-default-project.sb3` is replaced with a non-empty file, it will be
used instead of the generated project.
