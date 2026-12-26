// The Ng academy characters that ship with the editor's sprite library.
//
// The costumes are PNG bitmaps at 2x resolution, exactly like Scratch's own
// library sprites. The PNGs are bundled here (see ./assets.js) rather than
// fetched from the Scratch CDN; sprite-library.jsx prepends this list to the
// standard Scratch library.
import girlIcon from './girl-icon.png';
import boyIcon from './boy-icon.png';
import owlIcon from './owl-icon.png';

const GIRL_COSTUME_ID = '06f95164ed7912f6684355bc402a93cf';
const BOY_COSTUME_ID = '4300ae8091ad552660868813567e9bf1';
const OWL_COSTUME_ID = 'b9cd9a9ff43f26ca3ad20a76584d0d62';

const costume = (assetId, name, width, height) => ({
    assetId,
    name,
    bitmapResolution: 2,
    md5ext: `${assetId}.png`,
    dataFormat: 'png',
    rotationCenterX: width / 2,
    rotationCenterY: height / 2
});

const sprite = (name, tags, key, assetId, costumeName, width, height, iconURL) => ({
    name,
    tags,
    isStage: false,
    variables: {},
    costumes: [costume(assetId, costumeName, width, height)],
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
        GIRL_COSTUME_ID,
        'فتاة',
        125,
        400,
        girlIcon
    ),
    sprite(
        'طالب',
        ['people'],
        'ng-academy-boy',
        BOY_COSTUME_ID,
        'ولد',
        124,
        400,
        boyIcon
    ),
    sprite(
        'بومة',
        ['animals'],
        'ng-academy-owl',
        OWL_COSTUME_ID,
        'بومة',
        325,
        400,
        owlIcon
    )
];

export default academySprites;
