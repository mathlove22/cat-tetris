(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CatCats = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var EXPRESSIONS = [
    { key: 'idle', label: '평온', desc: '반짝이는 기본 눈' },
    { key: 'blink', label: '깜빡', desc: '살짝 졸린 깜빡임' },
    { key: 'happy', label: '행복', desc: '웃는 눈 ^ ^' },
    { key: 'surprised', label: '놀람!', desc: '눈이 커엉!' },
    { key: 'star', label: '반짝', desc: '별사탕 눈' },
    { key: 'dizzy', label: '어지럼', desc: 'X_X 눈' }
  ];

  var BREEDS = {
    tabby: {
      key: 'tabby', piece: 'I', name: '치즈냥', species: '아메리칸 숏헤어',
      tagline: '이마에 M무늬, 호기심 대장',
      color: '#FF9F43', light: '#FFC47D', dark: '#E07A1C',
      outline: '#5A3B2E', fur: '#FFB25F', furDark: '#EE8E3A', muzzle: '#FFF1DE', innerEar: '#FFB4B8',
      eye: ['#FFD866', '#E08A22'], nose: '#FF8FA5', blush: '#FF6F91', stripe: '#E07B2B',
      pattern: 'tabby', earType: 'pointed'
    },
    cream: {
      key: 'cream', piece: 'O', name: '모찌', species: '먼치킨',
      tagline: '볼따구 복슬복슬 크림 고양이',
      color: '#FFD44F', light: '#FFEA9A', dark: '#EBAF1C',
      outline: '#5B4130', fur: '#FFE48F', furDark: '#F4CB60', muzzle: '#FFF9E4', innerEar: '#FFB9C2',
      eye: ['#B27A4B', '#6E4426'], nose: '#FF8FA5', blush: '#FF7E9D',
      pattern: 'bow', earType: 'pointed'
    },
    blue: {
      key: 'blue', piece: 'T', name: '루나', species: '러시안 블루',
      tagline: '초록 눈이 매력적인 도도냥',
      color: '#A98BFA', light: '#CDBCFF', dark: '#8561E4',
      outline: '#453971', fur: '#B7A5F6', furDark: '#9C87E8', muzzle: '#E9E2FF', innerEar: '#EBB4DA',
      eye: ['#8BF2B8', '#27A96A'], nose: '#E58FB0', blush: '#FF7FB0',
      pattern: 'plain', earType: 'tall'
    },
    siamese: {
      key: 'siamese', piece: 'S', name: '라떼', species: '샴',
      tagline: '포인트 컬러가 멋진 수다쟁이',
      color: '#5FD39A', light: '#98EBBF', dark: '#33B178',
      outline: '#6B4636', fur: '#FFF0D4', furDark: '#EFD9B5', muzzle: '#FFF7E6', innerEar: '#D8A28E',
      eye: ['#8FDBFF', '#2F8FEB'], nose: '#F0949F', blush: '#FF8BA4',
      point: '#6E4B3A', pointDark: '#5A3A2E',
      pattern: 'siamese', earType: 'pointed'
    },
    persian: {
      key: 'persian', piece: 'Z', name: '구름', species: '페르시안',
      tagline: '장모가 복슬복슬한 새침냥',
      color: '#FF8FAB', light: '#FFB8CB', dark: '#EA6487',
      outline: '#5C4050', fur: '#FFF7EE', furDark: '#F1E2D6', muzzle: '#FFFFFF', innerEar: '#FFB0C0',
      eye: ['#9BD8FF', '#3F92E8'], nose: '#FF8FA5', blush: '#FF7E9D',
      pattern: 'fluff', earType: 'round'
    },
    british: {
      key: 'british', piece: 'J', name: '보리', species: '브리티시 숏헤어',
      tagline: '접힌 귀가 앙증맞은 통통냥',
      color: '#66AEF7', light: '#9CCDFF', dark: '#4088DC',
      outline: '#2F3D63', fur: '#93A8CF', furDark: '#7A90BC', muzzle: '#D2DEF2', innerEar: '#E9AFC4',
      eye: ['#FFCE6B', '#E08A1E'], nose: '#E58FB0', blush: '#FF7FA6',
      pattern: 'fold', earType: 'fold'
    },
    calico: {
      key: 'calico', piece: 'L', name: '삼색이', species: '캘리코',
      tagline: '오드아이 행운냥',
      color: '#45CFC4', light: '#86E6DF', dark: '#1FA89D',
      outline: '#4C3A48', fur: '#FFFDF8', furDark: '#EFE6DC', muzzle: '#FFFFFF', innerEar: '#FFB3C0',
      eyeL: ['#FFD35C', '#E08A22'], eyeR: ['#9BD8FF', '#3F92E8'], nose: '#FF8FA5', blush: '#FF7E9D',
      patch1: '#FFAE5E', patch2: '#5C4B58',
      pattern: 'calico', earType: 'pointed'
    }
  };

  var PIECE_ORDER = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  var PIECE_BREEDS = {
    I: 'tabby', O: 'cream', T: 'blue', S: 'siamese', Z: 'persian', J: 'british', L: 'calico'
  };
  var PIECE_CELLS = {
    I: [[0, 0], [1, 0], [2, 0], [3, 0]],
    O: [[0, 0], [1, 0], [0, 1], [1, 1]],
    T: [[1, 0], [0, 1], [1, 1], [2, 1]],
    S: [[1, 0], [2, 0], [0, 1], [1, 1]],
    Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
    J: [[0, 0], [0, 1], [1, 1], [2, 1]],
    L: [[2, 0], [0, 1], [1, 1], [2, 1]]
  };

  var HEAD = 'M50 27 C67 27 83 38 84 57 C85 74 69 87 50 87 C31 87 15 74 16 57 C17 38 33 27 50 27 Z';

  var EARS = {
    pointed: {
      outer: 'M26.5 43 C23 36 21 27 22 17.5 C22.4 13 26 12 29.6 14 C36.5 18 42.5 23 46 29 Z',
      inner: 'M28.8 37 C26.2 31 25.2 24 25.8 19.2 C26.2 16.8 28.2 16.6 30.2 18 C34.6 21 38.2 24.6 40.6 28.2 Z'
    },
    tall: {
      outer: 'M25.5 43 C22 35 20 23 21.5 11.5 C22 7.5 26 7 29.5 9.5 C37 15 43.5 22 46.5 29 Z',
      inner: 'M28 37 C25.5 30 24.2 22 25 16.6 C25.4 13.8 27.8 13.6 30 15.4 C35 19.6 39 24.4 41.2 28.6 Z'
    },
    round: {
      outer: 'M27 40 C23 35 20.5 27 24.5 22.5 C29.5 19 37.5 22 44 28 Z',
      inner: 'M29 35 C26.8 31.5 26.2 27.5 28.4 25.6 C31.5 24 36 26 39.6 29.2 Z'
    },
    fold: {
      outer: 'M22 37 C19.5 29 25 22.5 33.5 23.5 C38.5 24 42 28 43 33 C36.5 31 29 32.5 22 37 Z',
      inner: 'M26.8 33.2 C26.8 30.2 29.8 28.2 33.6 28.9 C36 29.4 38 30.8 39 32.4 C34.8 31.9 30.8 32.4 26.8 33.2 Z'
    }
  };

  var uid = 0;

  function star4(cx, cy, R, r) {
    var pts = [];
    for (var i = 0; i < 4; i++) {
      var a = (-90 + i * 90) * Math.PI / 180;
      pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
      var b = a + Math.PI / 4;
      pts.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]);
    }
    return 'M' + pts.map(function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join(' L') + ' Z';
  }

  function eyeGrad(p, key, colors) {
    return '<linearGradient id="' + p + '-' + key + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + colors[0] + '"/>' +
      '<stop offset="1" stop-color="' + colors[1] + '"/></linearGradient>';
  }

  function tileLayer(b, p) {
    return '' +
      '<rect x="3" y="6" width="94" height="93" rx="23" fill="' + b.dark + '" opacity="0.62"/>' +
      '<rect x="3" y="2" width="94" height="94" rx="23" fill="url(#' + p + '-tile)"/>' +
      '<path d="M16 22 C18 12 30 5.5 46 5.5 L52 5.5 L52 13 C38 13 28 16.5 20 25.5 C18 27.5 15.5 25.5 16 22 Z" fill="#fff" opacity="0.3"/>' +
      '<rect x="5.3" y="4.3" width="89.4" height="89.4" rx="20.8" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="2"/>' +
      '<g fill="#fff" opacity="0.3"><path d="' + star4(13.5, 13.5, 4.4, 1.5) + '"/><path d="' + star4(86.5, 12.5, 3.4, 1.2) + '"/></g>' +
      '<g transform="translate(82 82) rotate(18) scale(0.46)" fill="#fff" opacity="0.27">' +
      '<ellipse cx="0" cy="5" rx="11.5" ry="9.5"/>' +
      '<ellipse cx="-13" cy="-7" rx="4.6" ry="6.2" transform="rotate(-22 -13 -7)"/>' +
      '<ellipse cx="-4.5" cy="-13.5" rx="4.6" ry="6.2"/>' +
      '<ellipse cx="4.5" cy="-13.5" rx="4.6" ry="6.2"/>' +
      '<ellipse cx="13" cy="-7" rx="4.6" ry="6.2" transform="rotate(22 13 -7)"/>' +
      '</g>';
  }

  function earsPart(b, strokeWidth) {
    var sh = EARS[b.earType];
    var lf = b.fur, rf = b.fur, li = b.innerEar, ri = b.innerEar, es = b.outline;
    if (b.pattern === 'siamese') { lf = rf = b.point; li = ri = b.innerEar; es = b.pointDark; }
    if (b.pattern === 'calico') { lf = b.patch1; rf = b.patch2; }
    if (b.pattern === 'fold') { lf = rf = b.furDark; }
    return '<g stroke="' + es + '" stroke-width="' + strokeWidth + '" stroke-linejoin="round">' +
      '<path d="' + sh.outer + '" fill="' + lf + '"/><path d="' + sh.inner + '" fill="' + li + '" stroke="none"/>' +
      '<g transform="translate(100 0) scale(-1 1)"><path d="' + sh.outer + '" fill="' + rf + '"/><path d="' + sh.inner + '" fill="' + ri + '" stroke="none"/></g>' +
      '</g>';
  }

  function glossyEye(cx, cy, grad, o) {
    var dir = cx < 50 ? 1 : -1;
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="6.6" ry="7.8" fill="url(#' + grad + ')" stroke="' + o + '" stroke-width="2.1"/>' +
      '<ellipse cx="' + cx + '" cy="' + (cy + 0.9) + '" rx="3.4" ry="5.2" fill="#2A1A2E"/>' +
      '<circle cx="' + (cx - 1.9 * dir) + '" cy="' + (cy - 3.1) + '" r="2.3" fill="#fff"/>' +
      '<circle cx="' + (cx + 1.9 * dir) + '" cy="' + (cy + 2.7) + '" r="1.1" fill="#fff" opacity="0.9"/>';
  }

  function sparkle(x, y, r) {
    return '<path d="' + star4(x, y, r, r * 0.34) + '" fill="#fff" opacity="0.93"/>';
  }

  function openMouth(x0, top, h, o) {
    var x1 = 100 - x0;
    return '<path d="M' + x0 + ' ' + top + ' Q50 ' + (top - 2.2) + ' ' + x1 + ' ' + top +
      ' Q' + x1 + ' ' + (top + h - 1.2) + ' 50 ' + (top + h) +
      ' Q' + x0 + ' ' + (top + h - 1.2) + ' ' + x0 + ' ' + top + ' Z" fill="#E85C79" stroke="' + o + '" stroke-width="2.1" stroke-linejoin="round"/>' +
      '<ellipse cx="50" cy="' + (top + h - 2.9) + '" rx="4.3" ry="2.5" fill="#FFA3B6"/>';
  }

  function faceSVG(b, expr, EL, ER) {
    var o = b.outline;
    function arcs(d, w) {
      return '<path d="' + d + '" fill="none" stroke="' + o + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    }
    var smile = arcs('M50 68.8 Q49.2 73 43.6 72.6 M50 68.8 Q50.8 73 56.4 72.6', 2.3);
    var nose = '<path d="M46.6 63.2 Q50 61.6 53.4 63.2 Q52.6 67 50 68 Q47.4 67 46.6 63.2 Z" fill="' + b.nose + '" stroke="' + o + '" stroke-width="1.5" stroke-linejoin="round"/>';
    var eyes = '', mouth = '', extras = '';

    if (expr === 'blink') {
      eyes = arcs('M29.5 56.5 Q35.5 61.6 41.5 56.5 M58.5 56.5 Q64.5 61.6 70.5 56.5', 3);
      mouth = smile;
    } else if (expr === 'happy') {
      eyes = arcs('M29.5 58 Q35.5 49 41.5 58 M58.5 58 Q64.5 49 70.5 58', 3.1);
      mouth = openMouth(42.5, 69, 10.5, o);
      extras = sparkle(18, 21, 4.8) + sparkle(84, 20, 3.6);
    } else if (expr === 'surprised') {
      eyes = '<circle cx="35" cy="54.5" r="11" fill="#fff" stroke="' + o + '" stroke-width="2.2"/>' +
        '<circle cx="35" cy="55.2" r="3.5" fill="#2A1A2E"/><circle cx="33.8" cy="53.6" r="1.3" fill="#fff"/>' +
        '<circle cx="65" cy="54.5" r="11" fill="#fff" stroke="' + o + '" stroke-width="2.2"/>' +
        '<circle cx="65" cy="55.2" r="3.5" fill="#2A1A2E"/><circle cx="63.8" cy="53.6" r="1.3" fill="#fff"/>';
      mouth = '<ellipse cx="50" cy="75" rx="4.4" ry="5.2" fill="#7A3348" stroke="' + o + '" stroke-width="1.9"/>' +
        '<ellipse cx="50" cy="77.8" rx="2.5" ry="1.7" fill="#FFA0B4"/>';
      extras = '<g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity="0.92">' +
        '<path d="M12.5 26 L8.5 21 M19.5 19 L17 12.5 M87.5 26 L91.5 21 M80.5 19 L83 12.5"/></g>';
    } else if (expr === 'star') {
      eyes = '<path d="' + star4(35.5, 56, 11.6, 3.9) + '" fill="#FFE45C" stroke="#B9751A" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="' + star4(64.5, 56, 11.6, 3.9) + '" fill="#FFE45C" stroke="#B9751A" stroke-width="1.6" stroke-linejoin="round"/>';
      mouth = openMouth(41.5, 68.8, 12.6, o);
      extras = sparkle(17, 21, 5.2) + sparkle(85, 19.5, 3.8);
    } else if (expr === 'dizzy') {
      eyes = arcs('M29.8 50.5 L41.2 62 M41.2 50.5 L29.8 62 M58.8 50.5 L70.2 62 M70.2 50.5 L58.8 62', 3.2);
      mouth = arcs('M42.5 73.5 Q46.25 69.8 50 73.5 Q53.75 77.2 57.5 73.5', 2.4);
    } else {
      eyes = glossyEye(35.5, 56, EL, o) + glossyEye(64.5, 56, ER, o);
      mouth = smile;
    }
    return { eyes: eyes, mouth: mouth, nose: nose, extras: extras };
  }

  function catSVG(breedKey, expr, opts) {
    var b = BREEDS[breedKey];
    if (!b) throw new Error('Unknown breed: ' + breedKey);
    var e = expr || 'idle';
    var o = (opts && opts.prefix) || ('c' + (++uid));
    var EL = o + '-eyeL', ER = o + '-eyeR';
    var f = faceSVG(b, e, EL, ER);
    var foldEars = b.pattern === 'fold';

    var defs = '<linearGradient id="' + o + '-tile" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + b.light + '"/><stop offset="1" stop-color="' + b.color + '"/></linearGradient>' +
      eyeGrad(o, 'eyeL', b.eyeL || b.eye) + eyeGrad(o, 'eyeR', b.eyeR || b.eye) +
      '<clipPath id="' + o + '-hc"><path d="' + HEAD + '"/></clipPath>';

    var s = '';
    if (!foldEars) s += earsPart(b, 2.7);

    if (b.pattern === 'fluff') {
      s += '<g fill="' + b.fur + '" stroke="' + b.outline + '" stroke-width="2.7" stroke-linejoin="round">' +
        '<circle cx="19" cy="64" r="8"/><circle cx="25" cy="75.5" r="8.6"/><circle cx="36" cy="84" r="6.8"/>' +
        '<circle cx="81" cy="64" r="8"/><circle cx="75" cy="75.5" r="8.6"/><circle cx="64" cy="84" r="6.8"/>' +
        '<path d="M43.5 30 Q45 21.5 50 25.5 Q54.5 20.5 56.5 29 Z"/></g>';
    }

    s += '<path d="' + HEAD + '" fill="' + b.fur + '" stroke="' + b.outline + '" stroke-width="2.7" stroke-linejoin="round"/>';
    if (foldEars) s += earsPart(b, 2.7);

    if (b.pattern === 'tabby') {
      s += '<g fill="none" stroke="' + b.stripe + '" stroke-linecap="round">' +
        '<path d="M50 28.5 L50 38.5 M41.5 30 L44 38 M58.5 30 L56 38" stroke-width="3"/>' +
        '<path d="M18.8 55.5 L25 57.4 M18.2 62 L25 62 M81.2 55.5 L75 57.4 M81.8 62 L75 62" stroke-width="2.6"/>' +
        '</g>';
    } else if (b.pattern === 'siamese') {
      s += '<g clip-path="url(#' + o + '-hc)"><ellipse cx="50" cy="57" rx="28.5" ry="19" fill="' + b.point + '"/></g>' +
        '<path d="' + HEAD + '" fill="none" stroke="' + b.outline + '" stroke-width="2.7" stroke-linejoin="round"/>';
    } else if (b.pattern === 'calico') {
      s += '<g clip-path="url(#' + o + '-hc)">' +
        '<path d="M8 54 C10 30 30 18 52 22 C50 34 42 41 31 44 C22 46.5 15 52 8 54 Z" fill="' + b.patch1 + '"/>' +
        '<path d="M92 53 C89 32 72 19 55 23 C57 36 65 43 76 47 C83 49.5 88 53 92 53 Z" fill="' + b.patch2 + '"/>' +
        '<circle cx="22" cy="73" r="5.2" fill="' + b.patch1 + '"/>' +
        '<circle cx="79.5" cy="74" r="4.6" fill="' + b.patch2 + '"/>' +
        '</g><path d="' + HEAD + '" fill="none" stroke="' + b.outline + '" stroke-width="2.7" stroke-linejoin="round"/>';
    }

    s += '<ellipse cx="43.2" cy="69" rx="10.2" ry="8.3" fill="' + b.muzzle + '"/><ellipse cx="56.8" cy="69" rx="10.2" ry="8.3" fill="' + b.muzzle + '"/>';

    var blushOp = (e === 'surprised' || e === 'star') ? 0.72 : 0.55;
    s += '<ellipse cx="24.5" cy="68" rx="5.6" ry="3.3" fill="' + b.blush + '" opacity="' + blushOp + '"/>' +
      '<ellipse cx="75.5" cy="68" rx="5.6" ry="3.3" fill="' + b.blush + '" opacity="' + blushOp + '"/>';

    s += '<g fill="none" stroke="' + b.outline + '" stroke-width="1.9" stroke-linecap="round" opacity="0.62">' +
      '<path d="M29.5 65.5 L12.5 62 M29.5 70.5 L12.5 73.5"/><path d="M70.5 65.5 L87.5 62 M70.5 70.5 L87.5 73.5"/></g>';

    s += f.mouth + f.eyes + f.nose + f.extras;

    if (b.pattern === 'bow') {
      s += '<g transform="translate(75.5 30) rotate(14)">' +
        '<path d="M0 0 C-3.5 -6.5 -10.5 -8 -12 -3.5 C-13.5 1 -10.5 5.5 -5.5 5 C-2 4.6 0 2.2 0 0 Z" fill="#FF8FA8" stroke="' + b.outline + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M0 0 C3.5 -6.5 10.5 -8 12 -3.5 C13.5 1 10.5 5.5 5.5 5 C2 4.6 0 2.2 0 0 Z" fill="#FF8FA8" stroke="' + b.outline + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<circle cx="0" cy="0.6" r="3" fill="#FFC0D0" stroke="' + b.outline + '" stroke-width="1.9"/></g>';
    }

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">' +
      '<defs>' + defs + '</defs>' + tileLayer(b, o) + s + '</svg>';
  }

  function breedForPiece(type) { return PIECE_BREEDS[type]; }

  function normalizedCells(type) {
    var cells = PIECE_CELLS[type];
    var minX = Infinity, minY = Infinity, maxX = 0, maxY = 0;
    cells.forEach(function (c) {
      if (c[0] < minX) minX = c[0];
      if (c[1] < minY) minY = c[1];
      if (c[0] > maxX) maxX = c[0];
      if (c[1] > maxY) maxY = c[1];
    });
    return {
      w: maxX - minX + 1,
      h: maxY - minY + 1,
      cells: cells.map(function (c) { return [c[0] - minX, c[1] - minY]; })
    };
  }

  function pieceHTML(type, opts) {
    opts = opts || {};
    var size = opts.size || 28;
    var expr = opts.expr || 'idle';
    var norm = normalizedCells(type);
    var breed = PIECE_BREEDS[type];
    var cls = opts.cls ? ' ' + opts.cls : '';
    return '<div class="piece-grid' + cls + '" style="--cols:' + norm.w + ';--rows:' + norm.h + ';--mini:' + size + 'px">' +
      norm.cells.map(function (c) {
        return '<div class="mini-cat" style="grid-column:' + (c[0] + 1) + ';grid-row:' + (c[1] + 1) + '">' +
          catSVG(breed, expr) + '</div>';
      }).join('') + '</div>';
  }

  return {
    EXPRESSIONS: EXPRESSIONS,
    BREEDS: BREEDS,
    PIECE_ORDER: PIECE_ORDER,
    PIECE_BREEDS: PIECE_BREEDS,
    PIECE_CELLS: PIECE_CELLS,
    catSVG: catSVG,
    pieceHTML: pieceHTML,
    normalizedCells: normalizedCells,
    breedForPiece: breedForPiece
  };
});
