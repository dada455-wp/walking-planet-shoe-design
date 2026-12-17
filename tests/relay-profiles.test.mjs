import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRelayProfiles, serializeRelayProfiles } from '../lib/relay-profiles.ts';

test('legacy configuration survives adding, activating and switching back from a new relay', () => {
  const original = { baseUrl: 'https://original.example/v1', apiKey: 'test-only-original', model: 'old-model' };
  const state = readRelayProfiles(JSON.stringify(original));
  assert.deepEqual(state.profiles.original, original);
  state.profiles.new = { baseUrl: 'https://new.example/v1', apiKey: 'test-only-new', model: 'new-model' };
  state.active = 'new';
  const saved = serializeRelayProfiles(state);
  assert.equal(JSON.parse(saved).baseUrl, state.profiles.new.baseUrl);
  assert.equal(JSON.parse(saved).apiKey, state.profiles.new.apiKey);
  const restored = readRelayProfiles(saved);
  assert.deepEqual(restored.profiles.original, original);
  restored.active = 'original';
  const active = JSON.parse(serializeRelayProfiles(restored));
  for (const key of ['baseUrl', 'apiKey', 'model']) assert.equal(active[key], original[key]);
  assert.deepEqual(readRelayProfiles(JSON.stringify(active)).profiles.new, state.profiles.new);
});

test('empty settings remain configurable; corrupt settings cannot silently overwrite old data', () => {
  assert.equal(readRelayProfiles(null).profiles.new.model, 'gpt-image-2');
  assert.throws(() => readRelayProfiles('{broken'));
});
