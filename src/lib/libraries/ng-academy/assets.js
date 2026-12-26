// Academy character costumes. These files live in this repository instead of
// the Scratch asset CDN, so they are imported through webpack and served by the
// custom store registered in src/lib/storage.js.
//
// The keys are the MD5 hashes of the PNG files; they must stay in sync with the
// assetId/md5ext values in ./index.js (and in src/lib/default-project).
import girl from './girl.png';
import girlWave from './girl-wave.png';
import girlPoint from './girl-point.png';
import girlThink from './girl-think.png';
import boy from './boy.png';
import boyWave from './boy-wave.png';
import boyThumbsup from './boy-thumbsup.png';
import owl from './owl.png';
import owlWave from './owl-wave.png';
import owlFly from './owl-fly.png';
import owlRead from './owl-read.png';

const ngAcademyAssets = {
    '26f2c1ea656478233749caf88989c76a': girl,
    '4b10b4464d35ea62a754b1e84ebf3c3a': girlWave,
    '304b57fd927b929ab95ba0f784869ee6': girlPoint,
    '27ba74cfb75505ed16c27b2eb1d6cd33': girlThink,
    '69449e56011e10816f59a9e617b6fefa': boy,
    'a162b3ccb4b05b377a2e33e0bd7e0fd9': boyWave,
    '93b16d1d976adeedb08f0eb8317501fa': boyThumbsup,
    '036cdaf5db41984357c1119fca18f321': owl,
    '01cc3b1923a524e514c7f8ae07d2b9e6': owlWave,
    '6f8cecc1688f07afa4ce9bf9ef9a2c64': owlFly,
    '6b6d20b18d9646c3eb3938fd7ed7c702': owlRead
};

export default ngAcademyAssets;
