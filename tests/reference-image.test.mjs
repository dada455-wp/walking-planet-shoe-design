import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ['compressImage', 'libraryReferenceToFile', 'masterReferenceFile'];
const source = ast.statements.filter(n => ts.isFunctionDeclaration(n) && names.includes(n.name?.text)).map(n => n.getText(ast)).join('\n');
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
function fixture({ broken = false, width = 4800, height = 3200 } = {}) {
  const events = []; let closed = false;
  const canvas = { width: 0, height: 0, getContext: () => ({ fillRect: () => events.push('white'), drawImage: () => events.push('draw') }), toBlob: (done, type) => done(new Blob(['encoded jpeg'], { type })) };
  const api = compileFunction(compiled + '\nreturn {compressImage,libraryReferenceToFile,masterReferenceFile};', ['createImageBitmap', 'document', 'fetch', 'reportDesignProgress', 'File'])(
    async () => { if (broken) throw new Error('bad image'); return { width, height, close: () => { closed = true; } }; },
    { createElement: () => canvas }, async () => new Response(new Blob(['webp input'], { type: 'image/webp' })),
    () => events.push('fallback'), File,
  );
  return { api, canvas, events, closed: () => closed };
}
test('reference image bytes, MIME and extension agree; oversized and transparent input normalized', async () => {
  const f = fixture(); const image = await f.api.libraryReferenceToFile('asset', 'reference.jpg');
  assert.equal(image.type, 'image/jpeg'); assert.equal(image.name, 'reference.jpg');
  assert.equal(await image.text(), 'encoded jpeg');
  assert.deepEqual([f.canvas.width, f.canvas.height], [2400, 1600]);
  assert.deepEqual(f.events, ['white', 'draw']); assert.equal(f.closed(), true);
});
test('unreadable optional reference falls back explicitly without failing the shoe task', async () => {
  const f = fixture({ broken: true });
  assert.equal(await f.api.masterReferenceFile({ id: 'draft', name: 'test', referenceImageKey: 'asset' }), undefined);
  assert.deepEqual(f.events, ['fallback']);
});

test('original small and medium photos retain exact bytes without JPEG recoding or invented resolution', async () => {
  for (const [width, height] of [[736, 572], [2400, 1600], [1600, 2400]]) {
    for (const type of ['image/png', 'image/webp', 'image/jpeg']) {
      const f = fixture({ width, height });
      const original = new File(['fine original cord pixels'], 'original', { type });
      assert.equal(await f.api.compressImage(original, true), original);
      assert.deepEqual(f.events, []);
      assert.equal(f.closed(), true);
    }
  }
});

test('oversized originals are bounded and losslessly encoded, references keep their JPEG contract', async () => {
  const f = fixture({ width: 3200, height: 4800 });
  const image = await f.api.compressImage(new File(['source'], 'shoe.jpg', { type: 'image/jpeg' }), true);
  assert.deepEqual([f.canvas.width, f.canvas.height], [1600, 2400]);
  assert.equal(image.type, 'image/png');
  assert.equal(image.name, 'shoe.png');
  assert.deepEqual(f.events, ['white', 'draw']);
  assert.equal(f.closed(), true);
});
