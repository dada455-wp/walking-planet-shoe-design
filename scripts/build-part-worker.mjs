import { realpathSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
// Reuse the project's existing compiler; no model or shoe upload is performed.
const require = createRequire(
  realpathSync(resolve('node_modules/wrangler/package.json')),
);
const { build } = require('esbuild');
const modelRequire = createRequire(
  realpathSync(resolve('node_modules/@huggingface/transformers/package.json')),
);
const ort = modelRequire.resolve('onnxruntime-web'),
  ortRequire = createRequire(ort),
  common = ortRequire.resolve('onnxruntime-common');
mkdirSync('public/vendor', { recursive: true });
await build({
  entryPoints: ['workers/shoe-parts.worker.ts'],
  outfile: 'public/vendor/shoe-parts.worker.js',
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  legalComments: 'eof',
  alias: {
    'onnxruntime-web': resolve(dirname(ort), 'ort.wasm.min.mjs'),
    'onnxruntime-common': resolve(dirname(common), '../esm/index.js'),
  },
  define: { 'process.env.NODE_ENV': '"production"' },
});
console.log('Browser-local shoe-part worker built.');
await build({
  entryPoints: ['workers/shoe-material.worker.ts'],
  outfile: 'public/vendor/shoe-material.worker.js',
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  legalComments: 'eof',
  alias: {
    'onnxruntime-web': resolve(dirname(ort), 'ort.wasm.min.mjs'),
    'onnxruntime-common': resolve(dirname(common), '../esm/index.js'),
  },
  define: { 'process.env.NODE_ENV': '"production"' },
});
console.log('Browser-local draft material worker built.');
