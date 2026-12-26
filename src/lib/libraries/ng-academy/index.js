// The Ng academy characters that ship with the editor's sprite library.
//
// Every costume of a character shares the same canvas size and rotation center,
// and is aligned on the same feet baseline, so switching costumes in the editor
// does not make the character jump. The costumes are PNGs at 2x resolution.
//
// The PNGs are bundled here (see ./assets.js) rather than fetched from the
// Scratch CDN; sprite-library.jsx prepends this list to the standard Scratch
// library.
import girlIcon from './girl-icon.png';
import boyIcon from './boy-icon.png';
import owlIcon from './owl-icon.png';

// Canvas sizes (pixels at 2x: 148x400 = 74x200 stage units).
const GIRL_WIDTH = 148;
const BOY_WIDTH = 154;
const OWL_WIDTH = 366;
const HEIGHT = 400;

const costume = (assetId, name, width) => ({
    assetId,
    name,
    bitmapResolution: 2,
    md5ext: `${assetId}.png`,
    dataFormat: 'png',
    rotationCenterX: width / 2,
    rotationCenterY: HEIGHT / 2
});

const sprite = (name, tags, key, costumes, iconURL) => ({
    name,
    tags,
    isStage: false,
    variables: {},
    costumes,
    sounds: [],
    blocks: {},
    // Extra fields for the library UI only; they are removed before the sprite
    // is handed to the VM (see sprite-library.jsx).
    key,
    iconURL
});

const academySprites = [
    sprite(
        'طالبة',
        ['people'],
        'ng-academy-girl',
        [
            costume('26f2c1ea656478233749caf88989c76a', 'فتاة', GIRL_WIDTH),
            costume('4b10b4464d35ea62a754b1e84ebf3c3a', 'تحية', GIRL_WIDTH),
            costume('304b57fd927b929ab95ba0f784869ee6', 'تشير', GIRL_WIDTH),
            costume('27ba74cfb75505ed16c27b2eb1d6cd33', 'تفكر', GIRL_WIDTH)
        ],
        girlIcon
    ),
    sprite(
        'طالب',
        ['people'],
        'ng-academy-boy',
        [
            costume('69449e56011e10816f59a9e617b6fefa', 'ولد', BOY_WIDTH),
            costume('a162b3ccb4b05b377a2e33e0bd7e0fd9', 'تحية', BOY_WIDTH),
            costume('93b16d1d976adeedb08f0eb8317501fa', 'ممتاز', BOY_WIDTH)
        ],
        boyIcon
    ),
    sprite(
        'بومة',
        ['animals'],
        'ng-academy-owl',
        [
            costume('036cdaf5db41984357c1119fca18f321', 'بومة', OWL_WIDTH),
            costume('01cc3b1923a524e514c7f8ae07d2b9e6', 'تحية', OWL_WIDTH),
            costume('6f8cecc1688f07afa4ce9bf9ef9a2c64', 'تحلق', OWL_WIDTH),
            costume('6b6d20b18d9646c3eb3938fd7ed7c702', 'تقرأ', OWL_WIDTH)
        ],
        owlIcon
    )
];

export default academySprites;
