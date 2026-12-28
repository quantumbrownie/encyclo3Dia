// Packs three.js into one plain script, site/vendor/three.min.js, that sets THREE for the scripts after it.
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
fs.copyFileSync(lib + '/LICENSE', at('site', 'vendor', 'three-LICENSE.txt'));
console.log(`Packed three.js ${version}, ${Math.round(fs.statSync(at('site', 'vendor', 'three.min.js')).size / 1000)} KB.`);
