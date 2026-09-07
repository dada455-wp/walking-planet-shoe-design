import test from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, unzipSync } from 'fflate';
import { safeDesignName, planExportFolders, createExportDirectory } from '../lib/design-export.ts';

test('export names preserve Chinese and sanitize Windows device names and paths', () => {
  assert.equal(safeDesignName(' 星球探索. '), '星球探索');
  assert.equal(safeDesignName('..'), '未命名设计');
  assert.equal(safeDesignName('a/b:c'), 'a-b-c');
  for (const name of ['CON', 'nul.png', 'COM1', 'LPT².txt']) {
    assert.equal(safeDesignName(name), `_${name}`);
  }
  assert.equal(safeDesignName('console'), 'console');
});

test('same names, sanitized names, case and Unicode variants get separate folders', () => {
  const drafts = ['探索', '探索', '探索 (2)', 'a/b', 'a:b', 'ABC', 'abc', 'é', 'e\u0301'].map(name => ({ name }));
  const plan = planExportFolders(drafts);
  assert.equal(new Set(plan.map(item => item.folderName.toLowerCase())).size, drafts.length);
  assert.deepEqual(plan.slice(0, 3).map(item => item.folderName), ['探索', '探索 (2)', '探索 (2) (2)']);
  assert.equal(drafts[3].name, 'a/b');
});

test('ZIP roundtrip retains all five images of two identically named designs', () => {
  const files = {};
  const drafts = [{ name: '探索', image: 1 }, { name: '探索', image: 2 }];
  for (const { draft, folderName } of planExportFolders(drafts)) {
    for (let angle = 0; angle < 5; angle++) files[`${folderName}/${angle}.png`] = new Uint8Array([draft.image, angle]);
  }
  const restored = unzipSync(zipSync(files));
  assert.equal(Object.keys(restored).length, 10);
  assert.deepEqual([...restored['探索/0.png']], [1, 0]);
  assert.deepEqual([...restored['探索 (2)/0.png']], [2, 0]);
});

test('directory export skips existing files and directories without opening them for writes', async () => {
  const entries = new Map([['探索', 'directory'], ['探索 (2)', 'file']]);
  const created = [];
  const root = { async getDirectoryHandle(name, { create }) {
    if (entries.get(name) === 'file') throw new DOMException('', 'TypeMismatchError');
    if (!entries.has(name) && !create) throw new DOMException('', 'NotFoundError');
    if (create) { created.push(name); entries.set(name, 'directory'); }
    return { name };
  } };
  const first = await createExportDirectory(root, '探索');
  const second = await createExportDirectory(root, '探索');
  assert.equal(first.folderName, '探索 (3)');
  assert.equal(second.folderName, '探索 (4)');
  assert.deepEqual(created, ['探索 (3)', '探索 (4)']);
});

test('permission and write failures propagate instead of probing forever or claiming success', async () => {
  const denied = new DOMException('', 'NotAllowedError');
  await assert.rejects(createExportDirectory({ async getDirectoryHandle() { throw denied; } }, '探索'), error => error === denied);
  const full = new DOMException('', 'QuotaExceededError');
  await assert.rejects(createExportDirectory({ async getDirectoryHandle(name, { create }) {
    throw create ? full : new DOMException('', 'NotFoundError');
  } }, '探索'), error => error === full);
});
