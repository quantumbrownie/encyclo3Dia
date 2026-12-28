// Packs three.js into one plain script, site/vendor/three.min.js, that sets THREE for the scripts after it.
// Its loader for ready-made 3D models goes into site/vendor/gltf-loader.js, which adds THREE.GLTFLoader when a page needs it.
// To update three.js: change its version in package.json, then run: npm install && node tools/data/three/make.mjs
// Read https://github.com/mrdoob/three.js/wiki/Migration-Guide first, and compare pages by picture afterwards.
import fs from 'fs';
import { build } from 'esbuild';
import { at } from '../../pages.mjs';

const lib = at('node_modules', 'three');
const { version } = JSON.parse(fs.readFileSync(lib + '/package.json', 'utf8'));
await build({
  stdin: { contents: "export * from 'three';", resolveDir: at() },
  bundle: true, minify: true, format: 'iife', globalName: 'THREE', target: 'es2020', legalComments: 'none',
  banner: { js: `/* three.js ${version}, MIT licence, threejs.org. Packed by tools/data/three/make.mjs */` },
  outfile: at('site', 'vendor', 'three.min.js'),
});
await build({
  stdin: { contents: "import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; THREE.GLTFLoader = GLTFLoader;", resolveDir: at() },
  bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'none',
  banner: { js: `/* GLTFLoader from three.js ${version}, MIT licence, threejs.org. Packed by tools/data/three/make.mjs */` },
  outfile: at('site', 'vendor', 'gltf-loader.js'),
  // use the THREE that is already on the page, not a second copy of it
  plugins: [{ name: 'page-three', setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'page' }));
    b.onLoad({ filter: /.*/, namespace: 'page' }, () => ({ contents: 'module.exports = THREE;' }));
  } }],
});
// the WebGPU version, for ?gpu: another build of three.js, with the part that translates the site's own drawing programs
const more = 'three/examples/jsm/transpiler/';
await build({
  stdin: { contents: `export * from 'three/webgpu'; ${['Transpiler', 'GLSLDecoder', 'TSLEncoder'].map(n => `export { default as ${n} } from '${more}${n}.js';`).join(' ')}`, resolveDir: at() },
  bundle: true, minify: true, format: 'iife', globalName: 'THREE', target: 'es2020', legalComments: 'none',
  banner: { js: `/* three.js ${version} for WebGPU, MIT licence, threejs.org. Packed by tools/data/three/make.mjs */` },
  outfile: at('site', 'vendor', 'three.webgpu.min.js'),
});
fs.copyFileSync(lib + '/LICENSE', at('site', 'vendor', 'three-LICENSE.txt'));
console.log(`Packed three.js ${version}, ${Math.round(fs.statSync(at('site', 'vendor', 'three.min.js')).size / 1000)} KB, and its model loader, ${Math.round(fs.statSync(at('site', 'vendor', 'gltf-loader.js')).size / 1000)} KB.`);
