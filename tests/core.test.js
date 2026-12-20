'use strict';
const assert = require('node:assert');
const GameCore = require('../game-core.js');
const Cats = require('../cats.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok  ' + name); }
  catch (err) { console.error('FAIL  ' + name); console.error(err && err.stack || err); process.exitCode = 1; }
}

function seeded(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fillRowExcept(core, y, exceptCols) {
  for (let x = 0; x < GameCore.COLS; x++) {
    if (!exceptCols.includes(x)) core.board[y][x] = { type: 'J', lockAt: 0 };
  }
}

test('every piece has 4 rotation states of 4 cells', () => {
  for (const t of GameCore.TYPES) {
    assert.strictEqual(GameCore.SHAPES[t].length, 4, t);
    for (const rot of GameCore.SHAPES[t]) assert.strictEqual(rot.length, 4, t);
  }
});

test('rotation-0 shapes match cat piece previews', () => {
  for (const t of Cats.PIECE_ORDER) {
    const norm = Cats.normalizedCells(t);
    const cells = GameCore.SHAPES[t][0];
    const minX = Math.min(...cells.map(c => c[0]));
    const minY = Math.min(...cells.map(c => c[1]));
    const shifted = cells.map(c => [c[0] - minX, c[1] - minY]);
    assert.deepStrictEqual(norm.cells, shifted, t);
  }
});

function drawSequence(seed, n) {
  const core = new GameCore(seeded(seed));
  const seq = [core.active.type];
  while (seq.length < n) seq.push(core._nextFromQueue());
  return seq;
}

test('7-bag gives each piece once per bag', () => {
  const seq = drawSequence(42, 7);
  assert.deepStrictEqual(seq.slice().sort(), ['I', 'J', 'L', 'O', 'S', 'T', 'Z']);
});

test('every consecutive bag is a full permutation (seeded)', () => {
  const seq = drawSequence(7, 70);
  for (let bag = 0; bag < 10; bag++) {
    const group = seq.slice(bag * 7, bag * 7 + 7);
    assert.deepStrictEqual(group.slice().sort(), ['I', 'J', 'L', 'O', 'S', 'T', 'Z'], 'bag ' + bag);
  }
});

test('7-bag is balanced over 98 pieces (seeded)', () => {
  const seq = drawSequence(7, 98);
  const count = {};
  for (const t of seq) count[t] = (count[t] || 0) + 1;
  for (const t of GameCore.TYPES) assert.strictEqual(count[t], 14, t);
});

test('active piece spawns inside the board', () => {
  const core = new GameCore(seeded(1));
  const cells = core.activeCells();
  for (const [x, y] of cells) {
    assert.ok(x >= 0 && x < GameCore.COLS, 'x ' + x);
    assert.ok(y >= 0 && y < GameCore.ROWS, 'y ' + y);
  }
});

test('horizontal movement stops at walls', () => {
  const core = new GameCore(seeded(2));
  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  assert.strictEqual(core.move(-1), true);
  assert.strictEqual(core.move(-1), true);
  assert.strictEqual(core.move(-1), true);
  assert.strictEqual(core.move(-1), true);
  assert.strictEqual(core.move(-1), false);
  assert.strictEqual(core.active.x, 0);
  core.active = { type: 'O', rot: 0, x: 7, y: 0 };
  assert.strictEqual(core.move(1), true);
  assert.strictEqual(core.move(1), false);
  assert.strictEqual(core.active.x, 8);
});

test('O piece ignores rotation', () => {
  const core = new GameCore(seeded(3));
  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  assert.strictEqual(core.rotate(1), null);
  assert.strictEqual(core.active.rot, 0);
});

test('T piece wall kick off the left wall', () => {
  const core = new GameCore(seeded(4));
  core.active = { type: 'T', rot: 1, x: -1, y: 5 };
  assert.ok(core.activeCells().every(([x]) => x >= 0));
  const res = core.rotate(1);
  assert.ok(res, 'rotation should succeed with a kick');
  assert.strictEqual(res.kick, 1);
  assert.strictEqual(core.active.rot, 2);
  assert.strictEqual(core.active.x, 0);
});

test('I piece wall kick off the left wall', () => {
  const core = new GameCore(seeded(5));
  core.active = { type: 'I', rot: 1, x: -2, y: 5 };
  const res = core.rotate(1);
  assert.ok(res);
  assert.strictEqual(res.kick, 2);
  assert.strictEqual(core.active.rot, 2);
  assert.strictEqual(core.active.x, 0);
});

test('four clockwise rotations return to the starting spot', () => {
  for (const t of ['T', 'J', 'L', 'S', 'Z', 'I']) {
    const core = new GameCore(seeded(6));
    core.active = { type: t, rot: 0, x: 3, y: 5 };
    const before = JSON.stringify(core.activeCells());
    for (let i = 0; i < 4; i++) assert.ok(core.rotate(1), t + ' rot ' + i);
    assert.strictEqual(core.active.rot, 0, t);
    assert.strictEqual(JSON.stringify(core.activeCells()), before, t);
  }
});

// Regression: Z rot 2/3 used to be a mirrored/broken shape, so the pink
// persian piece looked mangled when rotated twice.
test('Z piece rotation states are exact clockwise rotations (not mirrors)', () => {
  const Z = GameCore.SHAPES.Z;
  const expected = [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [0, 1], [1, 1], [0, 2]]
  ];
  for (let rot = 0; rot < 4; rot++) {
    assert.deepStrictEqual(Z[rot].slice().sort().map(String).sort(), expected[rot].slice().map(String).sort(), 'Z rot ' + rot);
  }
  // Z must stay chiral: its 180° state can never equal S's 180° state.
  assert.notDeepStrictEqual(JSON.stringify(GameCore.SHAPES.Z[2]), JSON.stringify(GameCore.SHAPES.S[2]));
});

test('every rotation state is 4-connected and equals rotating the previous state CW', () => {
  for (const t of ['I', 'T', 'S', 'Z', 'J', 'L']) {
    const states = GameCore.SHAPES[t];
    for (let rot = 0; rot < 4; rot++) {
      const cells = states[rot];
      // connectivity: BFS over 4-neighbours must reach all 4 cells
      const key = c => c[0] + ',' + c[1];
      const seen = new Set([key(cells[0])]);
      const stack = [cells[0]];
      while (stack.length) {
        const [x, y] = stack.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const n = [x + dx, y + dy];
          if (!seen.has(key(n)) && cells.some(c => c[0] === n[0] && c[1] === n[1])) { seen.add(key(n)); stack.push(n); }
        }
      }
      assert.strictEqual(seen.size, 4, t + ' rot ' + rot + ' disconnected');
      // next state must be the clockwise rotation of this one
      const next = states[(rot + 1) % 4];
      // generic CW on NxN grid: (x, y) -> (N-1-y, x)
      const n = t === 'I' ? 4 : 3;
      const expect = cells.map(([x, y]) => [n - 1 - y, x]).map(key).sort();
      assert.deepStrictEqual(next.map(key).sort(), expect, t + ' rot ' + rot + ' -> ' + ((rot + 1) % 4));
    }
  }
});

test('gravity step does not add score, soft drop adds 1 per cell', () => {
  const core = new GameCore(seeded(8));
  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  const s0 = core.score;
  assert.strictEqual(core.moveDown(), true);
  assert.strictEqual(core.score, s0);
  assert.strictEqual(core.softDrop(), true);
  assert.strictEqual(core.score, s0 + 1);
  assert.strictEqual(core.active.y, 2);
});

test('ghost position sits on the floor and hard drop scores 2 per cell', () => {
  const core = new GameCore(seeded(9));
  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  assert.strictEqual(core.ghostY(), 18);
  const res = core.hardDrop(1000);
  assert.strictEqual(res.distance, 18);
  assert.strictEqual(core.score, 36);
  assert.strictEqual(core.board[18][4].type, 'O');
  assert.strictEqual(core.board[19][5].type, 'O');
  assert.strictEqual(core.board[19][4].lockAt, 1000);
});

test('single line clear: score, lines, combo and row removal', () => {
  const core = new GameCore(seeded(10));
  fillRowExcept(core, 19, [4, 5]);
  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  const before = core.queue.slice();
  const res = core.hardDrop(500);
  assert.deepStrictEqual(res.lock.rows, [19]);
  assert.strictEqual(core.phase, 'clearing');
  const resolved = core.resolveClear();
  assert.strictEqual(resolved.count, 1);
  assert.strictEqual(resolved.gained, 100);
  assert.strictEqual(resolved.combo, 1);
  assert.strictEqual(resolved.level, 1);
  assert.strictEqual(resolved.levelUp, false);
  assert.strictEqual(core.lines, 1);
  assert.strictEqual(core.score, 36 + 100);
  assert.ok(core.board[0].every(c => c === null), 'fresh empty row pushed at the top');
  assert.strictEqual(core.board[19][4].type, 'O', 'upper half of the O drops into the cleared row');
  assert.strictEqual(core.board[19][9], null, 'old bottom row is gone');
  assert.strictEqual(core.queue.length, 5);
  assert.notDeepStrictEqual(core.queue, before);
  assert.strictEqual(core.phase, 'playing');
  assert.ok(core.active, 'next piece spawned');
});

test('four-line clear (tetris) scores 800 and shifts rows above', () => {
  const core = new GameCore(seeded(11));
  core.board[15][9] = { type: 'T', lockAt: 0 };
  for (let y = 16; y <= 19; y++) fillRowExcept(core, y, [0]);
  core.active = { type: 'I', rot: 1, x: -2, y: 0 };
  const res = core.hardDrop(0);
  assert.deepStrictEqual(res.lock.rows, [16, 17, 18, 19]);
  const resolved = core.resolveClear();
  assert.strictEqual(resolved.count, 4);
  assert.strictEqual(resolved.gained, 800);
  assert.strictEqual(core.lines, 4);
  assert.strictEqual(core.board[19][9].type, 'T', 'stack above cleared rows shifts down');
  for (let x = 0; x < 10; x++) assert.strictEqual(core.board[16][x], null);
});

test('combo bonus applies on consecutive clears and resets on a dry lock', () => {
  const core = new GameCore(seeded(12));
  fillRowExcept(core, 19, [4, 5]);
  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  core.hardDrop(0);
  let r = core.resolveClear();
  assert.strictEqual(r.combo, 1);

  fillRowExcept(core, 19, [4, 5]);
  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  core.hardDrop(0);
  r = core.resolveClear();
  assert.strictEqual(r.combo, 2);
  assert.strictEqual(r.gained, 100 + 50, 'second clear in a row adds combo bonus');

  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  core.hardDrop(0);
  assert.strictEqual(core.combo, 0, 'dry lock resets combo');
});

test('level rises every 10 lines and new level is used for the next clear', () => {
  const core = new GameCore(seeded(13));
  core.lines = 9;
  fillRowExcept(core, 19, [4, 5]);
  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  core.hardDrop(0);
  const r = core.resolveClear();
  assert.strictEqual(r.level, 2);
  assert.strictEqual(r.levelUp, true);
  assert.strictEqual(r.gained, 100, 'gain computed with level before promotion');
  assert.strictEqual(core.level, 2);

  fillRowExcept(core, 19, [4, 5]);
  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  core.hardDrop(0);
  const r2 = core.resolveClear();
  assert.strictEqual(r2.gained, 300, 'single at level 2 = 200 + 100 combo bonus');
  assert.strictEqual(r2.combo, 2);
});

test('hold swaps pieces and can only be used once per lock', () => {
  const core = new GameCore(seeded(14));
  const first = core.active.type;
  const upcoming = core.queue[0];
  const h = core.hold();
  assert.strictEqual(h.held, first);
  assert.strictEqual(core.holdType, first);
  assert.strictEqual(core.active.type, upcoming);
  assert.strictEqual(core.canHold, false);
  assert.strictEqual(core.hold(), null, 'second hold blocked');

  core.hardDrop(0);
  assert.strictEqual(core.canHold, true);
  const second = core.active.type;
  const h2 = core.hold();
  assert.ok(h2);
  assert.strictEqual(h2.held, second);
  assert.strictEqual(core.active.type, first, 'held piece comes back');
  assert.strictEqual(core.holdType, second);
});

test('soft drop cannot pass through locked cells', () => {
  const core = new GameCore(seeded(15));
  core.board[19][4] = { type: 'T', lockAt: 0 };
  core.active = { type: 'O', rot: 0, x: 4, y: 0 };
  assert.strictEqual(core.ghostY(), 17);
  let n = 0;
  while (core.softDrop()) n++;
  assert.strictEqual(n, 17);
  assert.strictEqual(core.isGrounded(), true);
});

test('game over when the next piece cannot spawn', () => {
  const core = new GameCore(seeded(16));
  for (const y of [0, 1]) for (let x = 3; x <= 6; x++) core.board[y][x] = { type: 'Z', lockAt: 0 };
  core.active = { type: 'O', rot: 0, x: 4, y: 10 };
  const ev = core.lock(2000);
  assert.strictEqual(ev.over, true);
  assert.strictEqual(core.phase, 'over');
  assert.strictEqual(core.move(-1), false);
  assert.strictEqual(core.rotate(1), null);
  assert.strictEqual(core.hardDrop(0), null);
});

test('lock fills board with piece cells and lock timestamp', () => {
  const core = new GameCore(seeded(17));
  core.active = { type: 'T', rot: 0, x: 3, y: 5 };
  const ev = core.lock(777);
  assert.deepStrictEqual(ev.rows, []);
  assert.strictEqual(core.board[5][4].type, 'T');
  assert.strictEqual(core.board[6][3].type, 'T');
  assert.strictEqual(core.board[6][4].lockAt, 777);
  assert.strictEqual(core.board[6][5].type, 'T');
  assert.strictEqual(core.pieces, 1);
});

test('reset restores a clean game', () => {
  const core = new GameCore(seeded(18));
  core.score = 1234; core.lines = 12; core.level = 2; core.holdType = 'I'; core.board[19][0] = { type: 'I', lockAt: 0 };
  core.reset();
  assert.strictEqual(core.score, 0);
  assert.strictEqual(core.lines, 0);
  assert.strictEqual(core.level, 1);
  assert.strictEqual(core.combo, 0);
  assert.strictEqual(core.holdType, null);
  assert.strictEqual(core.canHold, true);
  assert.strictEqual(core.phase, 'playing');
  assert.strictEqual(core.board[19][0], null);
  assert.ok(core.active && core.queue.length === 5);
});

test('cat SVG: all 7 breeds x 6 expressions render cleanly', () => {
  for (const breed of Object.keys(Cats.BREEDS)) {
    for (const ex of Cats.EXPRESSIONS) {
      const svg = Cats.catSVG(breed, ex.key);
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), breed + '/' + ex.key);
      assert.ok(!/undefined|NaN/.test(svg), 'no broken values in ' + breed + '/' + ex.key);
      assert.ok(svg.includes('viewBox="0 0 100 100"'));
    }
  }
});

test('cat SVG: inline instances use unique gradient ids', () => {
  const a = Cats.catSVG('tabby', 'idle');
  const b = Cats.catSVG('tabby', 'idle');
  const idA = a.match(/id="([^"]+)-tile"/)[1];
  const idB = b.match(/id="([^"]+)-tile"/)[1];
  assert.notStrictEqual(idA, idB);
  assert.ok(a.includes('url(#' + idA + '-tile)'));
});

test('cat SVG: fixed prefix keeps output stable for sprite caching', () => {
  const a = Cats.catSVG('calico', 'surprised', { prefix: 's' });
  const b = Cats.catSVG('calico', 'surprised', { prefix: 's' });
  assert.strictEqual(a, b);
  assert.ok(a.includes('id="s-tile"'));
});

test('piece previews use one cat per cell', () => {
  for (const t of Cats.PIECE_ORDER) {
    const html = Cats.pieceHTML(t, { size: 24 });
    assert.strictEqual((html.match(/<svg/g) || []).length, 4, t);
    assert.ok(html.includes('--mini:24px'));
  }
});

test('meow clips are human-made, embedded CC0 mp3 data URIs', () => {
  const prev = global.window;
  global.window = {};
  try {
    delete require.cache[require.resolve('../meow-clips.js')];
    require('../meow-clips.js');
    const clips = global.window.CatMeowClips;
    assert.ok(Array.isArray(clips) && clips.length === 5, '5 human-made meow clips');
    const credits = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'sounds', 'CREDITS.md'), 'utf8');
    const allowed = [
      ['AntumDeluge (OpenGameArt)', 'https://opengameart.org/content/kitten-mew'],
      ['Joseph Sardin (BigSoundBank)', 'https://bigsoundbank.com/cat-meow-made-with-mouth-s0926.html']
    ];
    for (const c of clips) {
      assert.ok(c.data.startsWith('data:audio/mpeg;base64,'), c.id);
      const buf = Buffer.from(c.data.split(',')[1], 'base64');
      assert.ok(buf.length > 7000, c.id + ' too small');
      assert.strictEqual(buf.slice(0, 3).toString('latin1'), 'ID3', c.id + ' mp3 header');
      assert.strictEqual(c.license, 'CC0 1.0');
      assert.ok(allowed.some(([author, source]) => author === c.author && source === c.source), c.id + ' source ' + c.author + ' / ' + c.source);
      assert.ok(credits.includes(c.source), 'credits list ' + c.source);
    }
    assert.ok(/mouth|Kitten Mew|imitating/i.test(clips.map(c => c.title).join(' ')), 'clips describe mouth-made meows');
    assert.ok(!/little-meow-of-a-cat/.test(credits), 'real-cat recordings removed');
    for (const f of ['meow-1.mp3', 'meow-2.mp3', 'meow-3.mp3', 'meow-4.mp3', 'meow-5.mp3']) {
      const raw = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'sounds', f));
      assert.ok(raw.length > 7000, f + ' exists in sounds/');
    }
  } finally {
    if (prev === undefined) delete global.window; else global.window = prev;
  }
});

console.log('\n' + passed + ' tests passed' + (process.exitCode ? ' (with failures)' : ''));
