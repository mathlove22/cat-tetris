(function () {
  'use strict';
  var C = window.CatCats;
  var BREEDS = C.BREEDS, PIECE_ORDER = C.PIECE_ORDER, PIECE_BREEDS = C.PIECE_BREEDS,
    EXPRESSIONS = C.EXPRESSIONS, catSVG = C.catSVG, pieceHTML = C.pieceHTML;
  var PIECE_DESC = { I: '4칸 일자', O: '2×2 네모', T: 'T자', S: 'S자', Z: 'Z자', J: 'J자', L: 'L자' };
  var exprKeys = EXPRESSIONS.map(function (e) { return e.key; });

  document.getElementById('brandCat').innerHTML = catSVG('cream', 'happy');

  document.getElementById('introStrip').innerHTML = ['idle', 'surprised', 'star'].map(function (e, i) {
    return '<span class="strip-cat cat">' + catSVG('tabby', e) + '</span>' +
      (i < 2 ? '<span class="strip-arrow" aria-hidden="true">→</span>' : '');
  }).join('');

  // 01 — breed cards
  var breedGrid = document.getElementById('breedGrid');
  PIECE_ORDER.forEach(function (type) {
    var key = PIECE_BREEDS[type];
    var b = BREEDS[key];
    var card = document.createElement('article');
    card.className = 'breed-card';
    card.style.setProperty('--tint', b.color);
    card.style.setProperty('--tint-soft', b.light);
    card.dataset.breed = key;
    card.dataset.expr = 'idle';
    card.innerHTML =
      '<div class="breed-hero">' +
        '<div class="cat cat-lg" data-cat>' + catSVG(key, 'idle') + '</div>' +
        '<span class="piece-tag">' + type + ' 조각</span>' +
      '</div>' +
      '<div class="breed-info">' +
        '<h3>' + b.name + '<span>' + b.species + '</span></h3>' +
        '<p class="tagline">' + b.tagline + '</p>' +
        '<div class="breed-piece">' + pieceHTML(type, { size: 24 }) +
          '<div><b>' + type + ' 블록</b><span>' + PIECE_DESC[type] + ' · 냥이 4마리</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="expr-chip" data-chip>평온 · 클릭해서 표정 바꾸기</div>';

    card.addEventListener('click', function () {
      var idx = (exprKeys.indexOf(card.dataset.expr) + 1) % exprKeys.length;
      var ex = exprKeys[idx];
      card.dataset.expr = ex;
      var cat = card.querySelector('[data-cat]');
      cat.innerHTML = catSVG(key, ex);
      card.querySelector('[data-chip]').textContent = EXPRESSIONS[idx].label + ' · ' + EXPRESSIONS[idx].desc;
      cat.classList.remove('pop');
      void cat.offsetWidth;
      cat.classList.add('pop');
    });
    breedGrid.appendChild(card);
  });

  // 02 — expression board
  var board = document.getElementById('exprBoard');
  var html = '<div class="ex-corner">냥이 <span>＼</span> 표정</div>';
  EXPRESSIONS.forEach(function (e) {
    html += '<div class="ex-head"><b>' + e.label + '</b><span>' + e.desc + '</span></div>';
  });
  PIECE_ORDER.forEach(function (type) {
    var key = PIECE_BREEDS[type];
    var b = BREEDS[key];
    html += '<div class="ex-breed"><div class="cat cat-sm">' + catSVG(key, 'idle') + '</div>' +
      '<div><b>' + b.name + '</b><span>' + b.species + '</span></div></div>';
    EXPRESSIONS.forEach(function (e) {
      html += '<button type="button" class="expr-cell" data-breed="' + key + '" data-expr="' + e.key + '" ' +
        'aria-label="' + b.name + ' ' + e.label + ' 표정"><div class="cat">' + catSVG(key, e.key) + '</div></button>';
    });
  });
  board.innerHTML = html;
  board.addEventListener('click', function (ev) {
    var btn = ev.target.closest ? ev.target.closest('.expr-cell') : null;
    if (!btn) return;
    var key = btn.dataset.breed;
    var idx = (exprKeys.indexOf(btn.dataset.expr) + 1) % exprKeys.length;
    btn.dataset.expr = exprKeys[idx];
    btn.querySelector('.cat').innerHTML = catSVG(key, exprKeys[idx]);
  });

  // 03 — piece gallery
  var gallery = document.getElementById('pieceGallery');
  PIECE_ORDER.forEach(function (type) {
    var key = PIECE_BREEDS[type];
    var b = BREEDS[key];
    var item = document.createElement('button');
    item.type = 'button';
    item.className = 'pg-item';
    item.style.setProperty('--tint', b.color);
    item.style.setProperty('--tint-soft', b.light);
    var exprIdx = 0;
    function render() {
      item.innerHTML =
        '<div class="pg-piece cat">' + pieceHTML(type, { size: 46, expr: exprKeys[exprIdx] }) + '</div>' +
        '<div class="pg-meta"><b>' + type + ' · ' + b.name + '</b><span>' + PIECE_DESC[type] + ' · ' + b.species + '</span></div>';
    }
    item.setAttribute('aria-label', type + ' 조각 표정 바꾸기');
    render();
    item.addEventListener('click', function () {
      exprIdx = (exprIdx + 1) % exprKeys.length;
      render();
      item.classList.remove('pop');
      void item.offsetWidth;
      item.classList.add('pop');
    });
    gallery.appendChild(item);
  });
})();
