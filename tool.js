/*
 * Floating tools: a background-music player and a calculator.
 * Settings come from js/config.js (music and calculator).
 */
(function () {
  'use strict';

  var S = window.SITE || {};
  var musicCfg = S.music && S.music.src ? S.music : null;
  var showCalc = S.calculator !== false;
  if (!musicCfg && !showCalc) return;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  var ICON_NOTE =
    '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M9 3v12.3A3.5 3.5 0 1 0 11 18.5V8.2l8-1.7v6.8A3.5 3.5 0 1 0 21 16.5V3z"/></svg>';
  var ICON_CALC =
    '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1 3v4h10V5zm1 7a1.2 1.2 0 1 0 0 2.4A1.2 1.2 0 0 0 8 12zm4 0a1.2 1.2 0 1 0 0 2.4A1.2 1.2 0 0 0 12 12zm4 0a1.2 1.2 0 1 0 0 2.4A1.2 1.2 0 0 0 16 12zM8 16.2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm4 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm4 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>';

  var dock = el('div', 'tools');
  dock.setAttribute('role', 'group');
  dock.setAttribute('aria-label', 'Extras');
  document.body.appendChild(dock);

  /* ---------------- Music player (boxy card) ---------------- */
  if (musicCfg) {
    var BIG_PLAY =
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    var BIG_PAUSE =
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>';

    var audio = new Audio();
    audio.loop = musicCfg.loop !== false;
    audio.preload = 'auto';
    var volume = typeof musicCfg.volume === 'number' ? Math.min(1, Math.max(0, musicCfg.volume)) : 0.5;
    audio.volume = volume;
    audio.src = encodeURI(musicCfg.src);

    var title = musicCfg.title || 'Music';
    var artist = musicCfg.artist || 'Background music';

    var card = el('section', 'player');
    card.setAttribute('aria-label', 'Music player');
    // Keep clicks on the player from changing the CRT channel behind it.
    ['pointerdown', 'click'].forEach(function (name) {
      card.addEventListener(name, function (event) { event.stopPropagation(); });
    });

    var top = el('div', 'player-top');

    var coverBox = el('div', 'player-cover');
    var note = el('span', 'player-note');
    note.innerHTML = ICON_NOTE;
    coverBox.appendChild(note);
    if (musicCfg.cover) {
      var cover = el('img', 'player-img');
      cover.alt = '';
      cover.draggable = false;
      cover.addEventListener('load', function () { card.classList.add('has-cover'); });
      cover.addEventListener('error', function () { cover.remove(); });
      cover.src = encodeURI(musicCfg.cover);
      coverBox.appendChild(cover);
    }

    var info = el('div', 'player-info');
    var titleRow = el('div', 'player-titlerow');
    var titleEl = el('div', 'player-title', title);
    var eq = el('span', 'player-eq');
    eq.setAttribute('aria-hidden', 'true');
    eq.innerHTML = '<i></i><i></i><i></i>';
    titleRow.appendChild(titleEl);
    titleRow.appendChild(eq);
    var artistEl = el('div', 'player-artist', artist);
    info.appendChild(titleRow);
    info.appendChild(artistEl);

    var playBtn = el('button', 'player-btn');
    playBtn.type = 'button';

    top.appendChild(coverBox);
    top.appendChild(info);
    top.appendChild(playBtn);
    card.appendChild(top);

    var seekRow = el('div', 'player-seekrow');
    var curEl = el('span', '', '0:00');
    var seek = el('input', 'player-seek');
    seek.type = 'range';
    seek.min = '0';
    seek.max = '1000';
    seek.value = '0';
    seek.disabled = true;
    seek.setAttribute('aria-label', 'Song position');
    var totEl = el('span', '', '0:00');
    seekRow.appendChild(curEl);
    seekRow.appendChild(seek);
    seekRow.appendChild(totEl);
    card.appendChild(seekRow);

    var volRow = el('div', 'player-volrow');
    volRow.appendChild(el('span', '', 'Volume'));
    var vol = el('input', 'player-vol');
    vol.type = 'range';
    vol.min = '0';
    vol.max = '100';
    vol.value = String(Math.round(volume * 100));
    vol.setAttribute('aria-label', 'Music volume');
    volRow.appendChild(vol);
    card.appendChild(volRow);

    var foldBtn = el('button', 'player-fold');
    foldBtn.type = 'button';
    card.appendChild(foldBtn);
    document.body.appendChild(card);

    function setFold(collapsed) {
      card.classList.toggle('collapsed', collapsed);
      foldBtn.textContent = collapsed ? '+' : '−';
      var text = collapsed ? 'Open music player' : 'Make music player smaller';
      foldBtn.title = text;
      foldBtn.setAttribute('aria-label', text);
      foldBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    }
    // Small phones start with the compact box so it does not cover the page.
    setFold(window.matchMedia('(max-width: 700px)').matches);
    foldBtn.addEventListener('click', function () { setFold(!card.classList.contains('collapsed')); });

    var wantPlay = musicCfg.autoplay !== false;
    var broken = false;
    var playing = false;

    function clock(sec) {
      if (!isFinite(sec) || sec < 0) return '0:00';
      var m = Math.floor(sec / 60);
      var s = Math.floor(sec % 60);
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function tickBar() {
      var d = audio.duration;
      var ok = isFinite(d) && d > 0;
      seek.disabled = !ok || broken;
      seek.value = ok ? String(Math.round((audio.currentTime / d) * 1000)) : '0';
      curEl.textContent = clock(audio.currentTime);
      totEl.textContent = ok ? clock(d) : '0:00';
    }

    function paint() {
      card.classList.toggle('on', playing);
      playBtn.innerHTML = playing ? BIG_PAUSE : BIG_PLAY;
      if (broken) {
        card.classList.add('broken');
        playBtn.disabled = true;
        seek.disabled = true;
        vol.disabled = true;
        artistEl.textContent = 'File not found. Check js/config.js and the "music" folder.';
        playBtn.title = artistEl.textContent;
        playBtn.setAttribute('aria-label', artistEl.textContent);
      } else {
        var text = (playing ? 'Pause: ' : 'Play: ') + title;
        playBtn.title = text;
        playBtn.setAttribute('aria-label', text);
      }
    }

    function start() {
      if (broken) return;
      var attempt = audio.play();
      if (attempt && attempt.then) {
        attempt.then(function () { playing = true; paint(); }).catch(function () { playing = false; paint(); });
      }
    }

    audio.addEventListener('error', function () { broken = true; playing = false; paint(); });
    audio.addEventListener('play', function () { playing = true; paint(); });
    audio.addEventListener('pause', function () { playing = false; paint(); });
    ['timeupdate', 'loadedmetadata', 'durationchange'].forEach(function (name) {
      audio.addEventListener(name, tickBar);
    });

    playBtn.addEventListener('click', function () {
      if (audio.paused) {
        wantPlay = true;
        start();
      } else {
        wantPlay = false;
        audio.pause();
      }
    });

    seek.addEventListener('input', function () {
      var d = audio.duration;
      if (isFinite(d) && d > 0) audio.currentTime = (Number(seek.value) / 1000) * d;
      curEl.textContent = clock(audio.currentTime);
    });

    vol.addEventListener('input', function () {
      audio.volume = Number(vol.value) / 100;
    });

    // Browsers only allow sound after the visitor does something on the page,
    // so music starts on the first click, tap or key press.
    function firstTouch(event) {
      if (event.target instanceof Element && event.target.closest('.player')) return;
      cleanup();
      if (wantPlay && audio.paused) start();
    }
    function cleanup() {
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (name) {
        window.removeEventListener(name, firstTouch, true);
      });
    }
    if (wantPlay) {
      start();
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (name) {
        window.addEventListener(name, firstTouch, true);
      });
    }
    paint();
    tickBar();
  }

  /* ---------------- Calculator ---------------- */
  if (showCalc) {
    var open = false;
    var panel = el('section', 'calc');
    panel.id = 'calc';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Calculator');
    // Keep clicks on the calculator from changing the CRT channel behind it.
    ['pointerdown', 'click'].forEach(function (name) {
      panel.addEventListener(name, function (event) { event.stopPropagation(); });
    });

    var head = el('div', 'calc-head');
    head.appendChild(el('span', '', 'Calculator'));
    var closeBtn = el('button', 'calc-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close calculator');
    head.appendChild(closeBtn);
    panel.appendChild(head);

    var screen = el('div', 'calc-screen');
    var exprLine = el('div', 'calc-expr', '\u00A0');
    var valueLine = el('output', 'calc-value', '0');
    valueLine.setAttribute('aria-live', 'polite');
    screen.appendChild(exprLine);
    screen.appendChild(valueLine);
    panel.appendChild(screen);

    var keys = el('div', 'calc-keys');
    panel.appendChild(keys);

    var calcBtn = el('button', 'tool-fab tool-fab-calc');
    calcBtn.type = 'button';
    calcBtn.innerHTML = ICON_CALC;
    calcBtn.setAttribute('aria-controls', 'calc');
    calcBtn.setAttribute('aria-expanded', 'false');
    calcBtn.setAttribute('aria-label', 'Open calculator');
    calcBtn.title = 'Calculator';
    dock.appendChild(calcBtn);
    document.body.appendChild(panel);

    var st = { cur: '0', prev: null, op: null, fresh: false, expr: '', error: false };

    function fmt(n) {
      if (!isFinite(n)) return 'Error';
      var x = Number(n.toPrecision(12));
      if (x !== 0 && (Math.abs(x) >= 1e15 || Math.abs(x) < 1e-9)) return x.toExponential(6).replace(/\.?0+e/, 'e');
      return String(x);
    }

    function show() {
      var text = st.cur;
      valueLine.textContent = text;
      valueLine.classList.toggle('small', text.length > 11);
      valueLine.classList.toggle('tiny', text.length > 16);
      exprLine.textContent = st.expr || '\u00A0';
    }

    function reset() {
      st.cur = '0';
      st.prev = null;
      st.op = null;
      st.fresh = false;
      st.expr = '';
      st.error = false;
    }

    function guard() {
      if (st.error) reset();
    }

    function compute(a, op, b) {
      if (op === '+') return a + b;
      if (op === '−') return a - b;
      if (op === '×') return a * b;
      if (op === '÷') return b === 0 ? NaN : a / b;
      return b;
    }

    function fail(message) {
      st.cur = message;
      st.prev = null;
      st.op = null;
      st.expr = '';
      st.error = true;
    }

    function digit(d) {
      guard();
      if (st.fresh) {
        st.cur = d;
        st.fresh = false;
        if (!st.op) st.expr = '';
      } else if (st.cur === '0') {
        st.cur = d;
      } else if (st.cur.replace(/[-.]/g, '').length < 14) {
        st.cur += d;
      }
      show();
    }

    function dot() {
      guard();
      if (st.fresh) {
        st.cur = '0.';
        st.fresh = false;
        if (!st.op) st.expr = '';
      } else if (st.cur.indexOf('.') === -1) {
        st.cur += '.';
      }
      show();
    }

    function operator(op) {
      guard();
      var value = parseFloat(st.cur);
      if (st.op && !st.fresh) {
        var result = compute(st.prev, st.op, value);
        if (!isFinite(result)) { fail('Cannot divide by 0'); show(); return; }
        value = result;
        st.cur = fmt(result);
      }
      st.prev = value;
      st.op = op;
      st.fresh = true;
      st.expr = fmt(value) + ' ' + op;
      show();
    }

    function equals() {
      guard();
      if (!st.op) return;
      var b = parseFloat(st.cur);
      var result = compute(st.prev, st.op, b);
      var line = fmt(st.prev) + ' ' + st.op + ' ' + fmt(b) + ' =';
      if (!isFinite(result)) { fail('Cannot divide by 0'); show(); return; }
      st.cur = fmt(result);
      st.expr = line;
      st.prev = null;
      st.op = null;
      st.fresh = true;
      show();
    }

    function percent() {
      guard();
      var value = parseFloat(st.cur);
      var result = st.op && st.prev !== null ? (st.prev * value) / 100 : value / 100;
      st.cur = fmt(result);
      st.fresh = false;
      show();
    }

    function negate() {
      guard();
      if (st.cur === '0') return;
      st.cur = st.cur.charAt(0) === '-' ? st.cur.slice(1) : '-' + st.cur;
      show();
    }

    function backspace() {
      guard();
      if (st.fresh) return;
      st.cur = st.cur.slice(0, -1);
      if (st.cur === '' || st.cur === '-') st.cur = '0';
      show();
    }

    function clearAll() {
      reset();
      show();
    }

    var layout = [
      ['C', 'fn', clearAll, 'Clear'],
      ['⌫', 'fn', backspace, 'Backspace'],
      ['%', 'fn', percent, 'Percent'],
      ['÷', 'op', function () { operator('÷'); }, 'Divide'],
      ['7', '', function () { digit('7'); }],
      ['8', '', function () { digit('8'); }],
      ['9', '', function () { digit('9'); }],
      ['×', 'op', function () { operator('×'); }, 'Multiply'],
      ['4', '', function () { digit('4'); }],
      ['5', '', function () { digit('5'); }],
      ['6', '', function () { digit('6'); }],
      ['−', 'op', function () { operator('−'); }, 'Subtract'],
      ['1', '', function () { digit('1'); }],
      ['2', '', function () { digit('2'); }],
      ['3', '', function () { digit('3'); }],
      ['+', 'op', function () { operator('+'); }, 'Add'],
      ['±', 'fn', negate, 'Plus or minus'],
      ['0', '', function () { digit('0'); }],
      ['.', '', dot, 'Decimal point'],
      ['=', 'eq', equals, 'Equals']
    ];

    layout.forEach(function (item) {
      var b = el('button', 'calc-key ' + item[1], item[0]);
      b.type = 'button';
      if (item[3]) b.setAttribute('aria-label', item[3]);
      b.addEventListener('click', item[2]);
      keys.appendChild(b);
    });

    function setOpen(next) {
      open = next;
      panel.hidden = !open;
      calcBtn.classList.toggle('on', open);
      calcBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      calcBtn.setAttribute('aria-label', open ? 'Close calculator' : 'Open calculator');
      if (open) {
        show();
        keys.querySelector('.eq').focus({ preventScroll: true });
      } else {
        calcBtn.focus({ preventScroll: true });
      }
    }

    calcBtn.addEventListener('click', function () { setOpen(!open); });
    closeBtn.addEventListener('click', function () { setOpen(false); });

    document.addEventListener('keydown', function (event) {
      if (!open || event.ctrlKey || event.metaKey || event.altKey) return;
      var k = event.key;
      if (k === 'Escape') {
        var lb = document.getElementById('lightbox');
        if (lb && !lb.hidden) return;
        setOpen(false);
        return;
      }
      if (/^[0-9]$/.test(k)) digit(k);
      else if (k === '.' || k === ',') dot();
      else if (k === '+') operator('+');
      else if (k === '-') operator('−');
      else if (k === '*' || k === 'x' || k === 'X') operator('×');
      else if (k === '/') operator('÷');
      else if (k === '%') percent();
      else if (k === 'Backspace') backspace();
      else if (k === 'Delete') clearAll();
      else if (k === '=' || k === 'Enter') {
        // Enter on a focused button already clicks it; only handle it from elsewhere.
        if (event.target instanceof Element && event.target.closest('button')) { if (k === 'Enter') return; }
        equals();
      } else return;
      event.preventDefault();
    });

    show();
  }
})();