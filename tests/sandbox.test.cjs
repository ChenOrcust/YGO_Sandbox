const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
const esbuild = require('esbuild');

function loadBundled(entry) {
  const filename = path.resolve(entry);
  const result = esbuild.buildSync({ entryPoints: [filename], bundle: true, platform: 'node', format: 'cjs', write: false });
  const loaded = new Module(filename, module);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  loaded._compile(result.outputFiles[0].text, filename);
  return loaded.exports;
}

const { parseYdk } = loadBundled('src/utils/ydk.ts');
const { useSandbox } = loadBundled('src/store/useSandbox.ts');
const state = () => useSandbox.getState();

test('YDK import separates sections and counts repeated passcodes', () => {
  const deck = parseYdk('#main\n123\n123\n#extra\n456\n!side\n789\n# comment\n');
  assert.deepEqual(deck.main, [{ passcode: '123', count: 2, section: 'main' }]);
  assert.deepEqual(deck.extra, [{ passcode: '456', count: 1, section: 'extra' }]);
  assert.deepEqual(deck.side, [{ passcode: '789', count: 1, section: 'side' }]);
});

test('restoring deck order and drawing preserve card identity', () => {
  state().clearAll();
  state().addCards([{ cardId: '1' }, { cardId: '2' }, { cardId: '3' }], 'deck', 1);
  const deck = () => state().cards.filter((c) => c.zone === 'deck').sort((a, b) => a.stackIndex - b.stackIndex);
  const original = deck().map((c) => c.instanceId);
  state().shuffleDeck();
  state().restoreDeckOrder();
  assert.deepEqual(deck().map((c) => c.instanceId), original);
  state().drawCards(1);
  assert.equal(state().cards.find((c) => c.instanceId === original[2]).zone, 'hand');
  assert.equal(deck().length, 2);
});

test('snapshots and notes survive file round trip', () => {
  state().clearAll();
  state().addCard({ name: 'Test card', zone: 'deck' });
  state().addSnapshot('First step');
  const combo = state().combos.find((c) => c.id === state().activeComboId);
  state().setNodeNote(combo.currentNodeId, 'Test note');
  const file = JSON.parse(JSON.stringify(state().toFile()));
  state().loadFile(file);
  const restored = state().combos.find((c) => c.id === state().activeComboId);
  assert.equal(restored.nodes.find((n) => n.id === restored.currentNodeId).note, 'Test note');
  assert.equal(state().cards[0].name, 'Test card');
});
