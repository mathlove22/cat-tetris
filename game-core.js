(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CatTetrisCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var COLS = 10;
  var ROWS = 20;
  var TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  var LOCK_DELAY = 500;
  var LINE_SCORE = [0, 100, 300, 500, 800];
  var SIZE = { I: 4, O: 2, T: 3, S: 3, Z: 3, J: 3, L: 3 };

  var SHAPE_SRC = {
    I: [
      ['0000', '1111', '0000', '0000'],
      ['0010', '0010', '0010', '0010'],
      ['0000', '0000', '1111', '0000'],
      ['0100', '0100', '0100', '0100']
    ],
    O: [
      ['11', '11'], ['11', '11'], ['11', '11'], ['11', '11']
    ],
    T: [
      ['010', '111', '000'],
      ['010', '011', '010'],
      ['000', '111', '010'],
      ['010', '110', '010']
    ],
    J: [
      ['100', '111', '000'],
      ['011', '010', '010'],
      ['000', '111', '001'],
      ['010', '010', '110']
    ],
    L: [
      ['001', '111', '000'],
      ['010', '010', '011'],
      ['000', '111', '100'],
      ['110', '010', '010']
    ],
    S: [
      ['011', '110', '000'],
      ['010', '011', '001'],
      ['000', '011', '110'],
      ['100', '110', '010']
    ],
    Z: [
      ['110', '011', '000'],
      ['001', '011', '010'],
      ['010', '110', '001'],
      ['000', '110', '011']
    ]
  };

  // SRS wall kicks converted to screen coordinates (x right, y down).
  var KICKS_JLSTZ = {
    '01': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '10': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '12': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '21': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '23': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '32': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '30': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '03': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]
  };
  var KICKS_I = {
    '01': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    '10': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    '12': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
    '21': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    '23': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    '32': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    '30': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    '03': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]]
  };

  var SHAPES = {};
  TYPES.forEach(function (type) {
    SHAPES[type] = SHAPE_SRC[type].map(function (rows, rot) {
      var cells = [];
      for (var y = 0; y < rows.length; y++) {
        for (var x = 0; x < rows[y].length; x++) {
          if (rows[y].charAt(x) === '1') cells.push([x, y]);
        }
      }
      // sanity: every rotation state must contain exactly 4 cells
      if (cells.length !== 4) throw new Error('Bad shape ' + type + ' rot ' + rot);
      return cells;
    });
  });

  function emptyBoard() {
    var board = [];
    for (var y = 0; y < ROWS; y++) {
      var row = [];
      for (var x = 0; x < COLS; x++) row.push(null);
      board.push(row);
    }
    return board;
  }

  function GameCore(rng) {
    this.rng = typeof rng === 'function' ? rng : Math.random;
    this.reset();
  }

  GameCore.prototype.reset = function () {
    this.board = emptyBoard();
    this.active = null;
    this.holdType = null;
    this.canHold = true;
    this.queue = [];
    this.bag = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = 0;
    this.pieces = 0;
    this.phase = 'playing';
    this.pendingRows = [];
    this.pendingGain = 0;
    this.pendingCount = 0;
    this.pendingTypes = [];
    this._refillQueue();
    this.spawnNext();
  };

  GameCore.prototype._shuffle = function (arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(this.rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };

  GameCore.prototype._refillQueue = function () {
    while (this.queue.length < 5) {
      if (!this.bag.length) this.bag = this._shuffle(TYPES.slice());
      this.queue.push(this.bag.pop());
    }
  };

  GameCore.prototype._nextFromQueue = function () {
    this._refillQueue();
    var t = this.queue.shift();
    this._refillQueue();
    return t;
  };

  GameCore.prototype.cellsOf = function (type, rot, x, y) {
    return SHAPES[type][rot].map(function (c) { return [x + c[0], y + c[1]]; });
  };

  GameCore.prototype.canPlace = function (type, rot, x, y) {
    var shape = SHAPES[type][rot];
    for (var i = 0; i < shape.length; i++) {
      var cx = x + shape[i][0];
      var cy = y + shape[i][1];
      if (cx < 0 || cx >= COLS || cy >= ROWS) return false;
      if (cy >= 0 && this.board[cy][cx]) return false;
    }
    return true;
  };

  GameCore.prototype.spawn = function (type) {
    var size = SIZE[type];
    var x = size === 2 ? 4 : 3;
    var y = 0;
    this.active = { type: type, rot: 0, x: x, y: y };
    if (!this.canPlace(type, 0, x, y)) {
      this.phase = 'over';
      return false;
    }
    return true;
  };

  GameCore.prototype.spawnNext = function () {
    return this.spawn(this._nextFromQueue());
  };

  GameCore.prototype.activeCells = function () {
    var a = this.active;
    if (!a) return [];
    return this.cellsOf(a.type, a.rot, a.x, a.y);
  };

  GameCore.prototype.move = function (dx) {
    var a = this.active;
    if (!a || this.phase !== 'playing') return false;
    if (this.canPlace(a.type, a.rot, a.x + dx, a.y)) {
      a.x += dx;
      return true;
    }
    return false;
  };

  GameCore.prototype.moveDown = function () {
    var a = this.active;
    if (!a || this.phase !== 'playing') return false;
    if (this.canPlace(a.type, a.rot, a.x, a.y + 1)) {
      a.y += 1;
      return true;
    }
    return false;
  };

  GameCore.prototype.softDrop = function () {
    if (this.moveDown()) {
      this.score += 1;
      return true;
    }
    return false;
  };

  GameCore.prototype.isGrounded = function () {
    var a = this.active;
    if (!a) return false;
    return !this.canPlace(a.type, a.rot, a.x, a.y + 1);
  };

  GameCore.prototype.ghostY = function () {
    var a = this.active;
    if (!a) return 0;
    var gy = a.y;
    while (this.canPlace(a.type, a.rot, a.x, gy + 1)) gy++;
    return gy;
  };

  GameCore.prototype.rotate = function (dir) {
    var a = this.active;
    if (!a || this.phase !== 'playing' || a.type === 'O') return null;
    var from = a.rot;
    var to = (from + (dir === 1 ? 1 : 3)) % 4;
    var kicks = (a.type === 'I' ? KICKS_I : KICKS_JLSTZ)[String(from) + String(to)];
    for (var i = 0; i < kicks.length; i++) {
      var nx = a.x + kicks[i][0];
      var ny = a.y + kicks[i][1];
      if (this.canPlace(a.type, to, nx, ny)) {
        a.rot = to;
        a.x = nx;
        a.y = ny;
        return { kick: i };
      }
    }
    return null;
  };

  GameCore.prototype.hardDrop = function (now) {
    var a = this.active;
    if (!a || this.phase !== 'playing') return null;
    var gy = this.ghostY();
    var dist = gy - a.y;
    a.y = gy;
    this.score += dist * 2;
    var lockEv = this.lock(now || 0);
    return { distance: dist, lock: lockEv };
  };

  GameCore.prototype.hold = function () {
    var a = this.active;
    if (!a || this.phase !== 'playing' || !this.canHold) return null;
    var cur = a.type;
    var prev = this.holdType;
    this.holdType = cur;
    this.canHold = false;
    var over = prev === null ? !this.spawnNext() : !this.spawn(prev);
    return { held: cur, swapped: prev, over: over };
  };

  GameCore.prototype.lock = function (now) {
    var a = this.active;
    if (!a || this.phase !== 'playing') return null;
    var cells = this.activeCells();
    var topOut = false;
    var self = this;
    cells.forEach(function (c) {
      if (c[1] < 0) { topOut = true; return; }
      self.board[c[1]][c[0]] = { type: a.type, lockAt: now || 0 };
    });
    if (topOut) {
      this.active = null;
      this.phase = 'over';
      return { type: a.type, cells: cells, rows: [], gain: 0, over: true };
    }
    this.pieces += 1;

    var rows = [];
    for (var y = 0; y < ROWS; y++) {
      var full = true;
      for (var x = 0; x < COLS; x++) {
        if (!this.board[y][x]) { full = false; break; }
      }
      if (full) rows.push(y);
    }

    if (rows.length) {
      var n = rows.length;
      this.phase = 'clearing';
      this.pendingRows = rows;
      this.pendingCount = n;
      this.pendingGain = LINE_SCORE[n] * this.level + (this.combo > 0 ? 50 * this.combo * this.level : 0);
      this.pendingTypes = rows.map(function (r) { return self.board[r][0].type; });
      this.active = null;
      this.canHold = true;
      return { type: a.type, cells: cells, rows: rows, gain: this.pendingGain, over: false };
    }

    this.combo = 0;
    this.canHold = true;
    var over = !this.spawnNext();
    return { type: a.type, cells: cells, rows: [], gain: 0, over: over };
  };

  GameCore.prototype.resolveClear = function () {
    if (this.phase !== 'clearing') return null;
    var rows = this.pendingRows.slice().sort(function (a, b) { return b - a; });
    var n = rows.length;
    for (var i = 0; i < rows.length; i++) this.board.splice(rows[i], 1);
    for (var j = 0; j < n; j++) this.board.unshift(new Array(COLS).fill(null));
    var prevLevel = this.level;
    this.lines += n;
    this.level = Math.floor(this.lines / 10) + 1;
    this.combo += 1;
    var gain = this.pendingGain;
    this.score += gain;
    this.pendingRows = [];
    this.pendingGain = 0;
    this.pendingCount = 0;
    this.pendingTypes = [];
    this.phase = 'playing';
    var over = !this.spawnNext();
    return {
      rows: rows.slice().sort(function (a, b) { return a - b; }),
      count: n,
      gained: gain,
      combo: this.combo,
      level: this.level,
      levelUp: this.level > prevLevel,
      over: over
    };
  };

  GameCore.COLS = COLS;
  GameCore.ROWS = ROWS;
  GameCore.TYPES = TYPES;
  GameCore.SIZE = SIZE;
  GameCore.SHAPES = SHAPES;
  GameCore.LOCK_DELAY = LOCK_DELAY;
  GameCore.LINE_SCORE = LINE_SCORE;

  return GameCore;
});
