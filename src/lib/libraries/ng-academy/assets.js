// Academy character costumes. These files live in this repository instead of
// the Scratch asset CDN, so they are imported through webpack and served by the
// custom store registered in src/lib/storage.js.
//
// The keys are the MD5 hashes of the PNG files; they must stay in sync with the
// assetId/md5ext values in ./index.js (and in src/lib/default-project).
import girlCostume from './girl.png';
import boyCostume from './boy.png';
import owlCostume from './owl.png';

const ngAcademyAssets = {
    '06f95164ed7912f6684355bc402a93cf': girlCostume,
    '4300ae8091ad552660868813567e9bf1': boyCostume,
    'b9cd9a9ff43f26ca3ad20a76584d0d62': owlCostume
};

export default ngAcademyAssets;
