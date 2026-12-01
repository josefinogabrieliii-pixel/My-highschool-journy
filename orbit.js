/*
 * OrbitImages: plain JavaScript version of the React Bits <OrbitImages /> component
 * (original component by Dominik Koch, https://x.com/dominikkoch).
 * Usage: const orbit = OrbitImages(containerElement, { images: [...], ... });
 *        orbit.destroy();
 */
(function () {
  'use strict';

  var SAMPLES = 720;
  var FRONT_GROW = 0.3;
  var BACK_SHRINK = 0.45;
  var BACK_DIM = 0.55;
  var INTRO_SPREAD = 1.3;
  var INTRO_FADE = 0.45;
  var DRAG_THRESHOLD = 5;

  function generateEllipsePath(cx, cy, rx, ry) {
    return 'M ' + (cx - rx) + ' ' + cy + ' A ' + rx + ' ' + ry + ' 0 1 0 ' + (cx + rx) + ' ' + cy + ' A ' + rx + ' ' + ry + ' 0 1 0 ' + (cx - rx) + ' ' + cy;
  }

  function generateCirclePath(cx, cy, r) {
    return generateEllipsePath(cx, cy, r, r);
  }

  function generateSquarePath(cx, cy, size) {
    var h = size / 2;
    return 'M ' + (cx - h) + ' ' + (cy - h) + ' L ' + (cx + h) + ' ' + (cy - h) + ' L ' + (cx + h) + ' ' + (cy + h) + ' L ' + (cx - h) + ' ' + (cy + h) + ' Z';
  }

  function generateRectanglePath(cx, cy, w, h) {
    var hw = w / 2;
    var hh = h / 2;
    return 'M ' + (cx - hw) + ' ' + (cy - hh) + ' L ' + (cx + hw) + ' ' + (cy - hh) + ' L ' + (cx + hw) + ' ' + (cy + hh) + ' L ' + (cx - hw) + ' ' + (cy + hh) + ' Z';
  }

  function generateTrianglePath(cx, cy, size) {
    var height = (size * Math.sqrt(3)) / 2;
    var hs = size / 2;
    return 'M ' + cx + ' ' + (cy - height / 1.5) + ' L ' + (cx + hs) + ' ' + (cy + height / 3) + ' L ' + (cx - hs) + ' ' + (cy + height / 3) + ' Z';
  }

  function generateStarPath(cx, cy, outerR, innerR, points) {
    var step = Math.PI / points;
    var path = '';
    for (var i = 0; i < 2 * points; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var angle = i * step - Math.PI / 2;
      var x = cx + r * Math.cos(angle);
      var y = cy + r * Math.sin(angle);
      path += i === 0 ? 'M ' + x + ' ' + y : ' L ' + x + ' ' + y;
    }
    return path + ' Z';
  }

  function generateHeartPath(cx, cy, size) {
    var s = size / 30;
    return 'M ' + cx + ' ' + (cy + 12 * s) + ' C ' + (cx - 20 * s) + ' ' + (cy - 5 * s) + ', ' + (cx - 12 * s) + ' ' + (cy - 18 * s) + ', ' + cx + ' ' + (cy - 8 * s) + ' C ' + (cx + 12 * s) + ' ' + (cy - 18 * s) + ', ' + (cx + 20 * s) + ' ' + (cy - 5 * s) + ', ' + cx + ' ' + (cy + 12 * s);
  }

  function generateInfinityPath(cx, cy, w, h) {
    var hw = w / 2;
    var hh = h / 2;
    return 'M ' + cx + ' ' + cy +
      ' C ' + (cx + hw * 0.5) + ' ' + (cy - hh) + ', ' + (cx + hw) + ' ' + (cy - hh) + ', ' + (cx + hw) + ' ' + cy +
      ' C ' + (cx + hw) + ' ' + (cy + hh) + ', ' + (cx + hw * 0.5) + ' ' + (cy + hh) + ', ' + cx + ' ' + cy +
      ' C ' + (cx - hw * 0.5) + ' ' + (cy + hh) + ', ' + (cx - hw) + ' ' + (cy + hh) + ', ' + (cx - hw) + ' ' + cy +
      ' C ' + (cx - hw) + ' ' + (cy - hh) + ', ' + (cx - hw * 0.5) + ' ' + (cy - hh) + ', ' + cx + ' ' + cy;
  }

  function generateWavePath(cx, cy, w, amplitude, waves) {
    var pts = [];
    var segs = waves * 20;
    var hw = w / 2;
    var i, x, y;
    for (i = 0; i <= segs; i++) {
      x = cx - hw + (w * i) / segs;
      y = cy + Math.sin((i / segs) * waves * 2 * Math.PI) * amplitude;
      pts.push(i === 0 ? 'M ' + x + ' ' + y : 'L ' + x + ' ' + y);
    }
    for (i = segs; i >= 0; i--) {
      x = cx - hw + (w * i) / segs;
      y = cy - Math.sin((i / segs) * waves * 2 * Math.PI) * amplitude;
      pts.push('L ' + x + ' ' + y);
    }
    return pts.join(' ') + ' Z';
  }

  var clamp = function (value, min, max) { return Math.min(max, Math.max(min, value)); };
  var toCssLength = function (value) { return typeof value === 'number' ? value + 'px' : value; };
  var wrapSigned = function (value) { return value - Math.round(value); };

  var cubicBezier = function (x1, y1, x2, y2) {
    var sample = function (a1, a2, t) { return ((1 - 3 * a2 + 3 * a1) * t + (3 * a2 - 6 * a1)) * t * t + 3 * a1 * t; };
    var slope = function (a1, a2, t) { return 3 * (1 - 3 * a2 + 3 * a1) * t * t + 2 * (3 * a2 - 6 * a1) * t + 3 * a1; };
    return function (x) {
      if (x <= 0 || x >= 1) return x;
      var t = x;
      for (var i = 0; i < 8; i++) {
        var s = slope(x1, x2, t);
        if (Math.abs(s) < 1e-6) break;
        t = clamp(t - (sample(x1, x2, t) - x) / s, 0, 1);
      }
      return sample(y1, y2, t);
    };
  };

  var EASINGS = {
    linear: function (t) { return t; },
    easeIn: cubicBezier(0.42, 0, 1, 1),
    easeOut: cubicBezier(0, 0, 0.58, 1),
    easeInOut: cubicBezier(0.42, 0, 0.58, 1)
  };

  var easeOutQuint = function (t) { return 1 - Math.pow(1 - t, 5); };

  function estimateAspect(o) {
    var shape = o.shape;
    var wide = shape === 'ellipse' || shape === 'rectangle' || shape === 'infinity' || shape === 'wave';
    var w = (wide ? o.radiusX : o.radius) * 2 + o.itemSize * 1.6;
    var h = (wide ? o.radiusY : o.radius) * 2 + o.itemSize * 1.6;
    return w > 0 && h > 0 ? w / h : 1;
  }

  /* ---------------- engine (same logic as the original component) ---------------- */

  function createEngine(root, config, setAspect) {
    var query = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var st = {
      lut: null,
      length: 0,
      front: 0,
      yMid: 0,
      yHalf: 1,
      bbox: [0, 0, 1, 1],
      width: 0,
      height: 0,
      scale: 0,
      size: 0,
      items: [],
      strokes: [],
      lap: 0,
      manual: 0,
      glide: 0,
      speed: 1,
      drag: null,
      seek: null,
      hovered: false,
      hoverIndex: -1,
      suppressUntil: 0,
      introStart: -1,
      introDone: !config.current.intro,
      visible: typeof IntersectionObserver === 'undefined',
      reduced: !!(query && query.matches),
      raf: 0,
      last: 0,
      destroyed: false
    };
    st.speed = st.reduced || config.current.paused ? 0 : 1;

    function collect() {
      st.items = Array.prototype.slice.call(root.querySelectorAll('[data-orbit-item]')).map(function (el) {
        return { el: el, t: '', o: '', z: '' };
      });
      st.strokes = Array.prototype.slice.call(root.querySelectorAll('[data-orbit-stroke]'));
    }

    function build() {
      var cfg = config.current;
      var path = root.querySelector('[data-orbit-path]');
      var length = 0;
      try {
        length = path ? path.getTotalLength() : 0;
      } catch (e) {
        length = 0;
      }
      if (!path || !length || !isFinite(length)) {
        st.lut = null;
        return;
      }
      var lut = new Float32Array(SAMPLES * 2);
      var angle = (cfg.rotation * Math.PI) / 180;
      var cos = Math.cos(angle);
      var sin = Math.sin(angle);
      var origin = cfg.baseWidth / 2;
      var x0 = Infinity;
      var x1 = -Infinity;
      var y0 = Infinity;
      var y1 = -Infinity;
      var front = 0;
      for (var i = 0; i < SAMPLES; i++) {
        var point = path.getPointAtLength((i / SAMPLES) * length);
        var dx = point.x - origin;
        var dy = point.y - origin;
        var x = origin + dx * cos - dy * sin;
        var y = origin + dx * sin + dy * cos;
        lut[i * 2] = x;
        lut[i * 2 + 1] = y;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        if (y > lut[front * 2 + 1] + 1e-6) front = i;
      }
      st.lut = lut;
      st.length = length;
      st.front = front / SAMPLES;
      st.yMid = (y0 + y1) / 2;
      st.yHalf = Math.max(1e-3, (y1 - y0) / 2);
      var depth = clamp(cfg.depth, 0, 1);
      var margin = (cfg.itemSize / 2) * (1 + depth * FRONT_GROW) * Math.max(1, cfg.hoverScale) + 2;
      st.bbox = [x0 - margin, y0 - margin, x1 + margin, y1 + margin];
      setAspect((x1 - x0 + margin * 2) / (y1 - y0 + margin * 2));
    }

    function layout() {
      var cfg = config.current;
      st.width = root.clientWidth;
      st.height = root.clientHeight;
      if (!st.lut) return;
      var bbox = st.bbox;
      var bx0 = bbox[0], by0 = bbox[1], bx1 = bbox[2], by1 = bbox[3];
      var scale = Math.min(st.width / (bx1 - bx0), st.height / (by1 - by0));
      st.scale = scale > 0 && isFinite(scale) ? scale : 0;
      st.size = cfg.itemSize * st.scale;
      st.items.forEach(function (it) {
        it.el.style.width = st.size + 'px';
        it.el.style.height = st.size + 'px';
      });
      if (!st.scale) return;
      var vw = st.width / st.scale;
      var vh = st.height / st.scale;
      var cx = (bx0 + bx1) / 2;
      var cy = (by0 + by1) / 2;
      Array.prototype.forEach.call(root.querySelectorAll('[data-orbit-svg]'), function (svg) {
        svg.setAttribute('viewBox', (cx - vw / 2) + ' ' + (cy - vh / 2) + ' ' + vw + ' ' + vh);
      });
      var clip = root.querySelector('[data-orbit-clip]');
      if (clip) {
        clip.setAttribute('x', String(cx - vw));
        clip.setAttribute('y', String(st.yMid));
        clip.setAttribute('width', String(vw * 2));
        clip.setAttribute('height', String(vh * 2));
      }
      st.strokes.forEach(function (stroke) {
        stroke.style.strokeWidth = String(cfg.pathWidth / st.scale);
      });
      applyDash(1);
    }

    function applyDash(reveal) {
      var cfg = config.current;
      var dash = cfg.pathDash > 0 && st.scale ? cfg.pathDash / st.scale : 0;
      st.strokes.forEach(function (stroke) {
        if (reveal < 1 && !dash) {
          stroke.style.strokeDasharray = st.length + ' ' + st.length;
          stroke.style.strokeDashoffset = String(st.length * (1 - reveal));
          stroke.style.opacity = '';
        } else {
          stroke.style.strokeDasharray = dash ? dash + ' ' + dash * 1.6 : '';
          stroke.style.strokeDashoffset = '';
          stroke.style.opacity = reveal < 1 ? String(reveal) : '';
        }
      });
    }

    function sample(u) {
      var f = (((u % 1) + 1) % 1) * SAMPLES;
      var i0 = Math.floor(f) % SAMPLES;
      var i1 = (i0 + 1) % SAMPLES;
      var t = f - Math.floor(f);
      var lut = st.lut;
      return [lut[i0 * 2] + (lut[i1 * 2] - lut[i0 * 2]) * t, lut[i0 * 2 + 1] + (lut[i1 * 2 + 1] - lut[i0 * 2 + 1]) * t];
    }

    function heading(u) {
      var a = sample(u - 2 / SAMPLES);
      var b = sample(u + 2 / SAMPLES);
      return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    }

    function progress() {
      var cfg = config.current;
      var ease = EASINGS[cfg.easing] || EASINGS.linear;
      var whole = Math.floor(st.lap);
      return (whole + ease(st.lap - whole)) * (cfg.direction === 'reverse' ? -1 : 1) + st.manual;
    }

    function offsetOf(index, count) {
      var cfg = config.current;
      if (cfg.fill) return index / Math.max(1, count);
      return (-index * cfg.itemSize * 1.3) / Math.max(1, st.length);
    }

    function write(it, key, prop, value) {
      if (it[key] !== value) {
        it[key] = value;
        it.el.style[prop] = value;
      }
    }

    function render(now) {
      var cfg = config.current;
      if (!st.lut || !st.scale) return;
      var p = progress();
      var count = st.items.length;
      var depth = clamp(cfg.depth, 0, 1);
      var bbox = st.bbox;
      var cx = (bbox[0] + bbox[2]) / 2;
      var cy = (bbox[1] + bbox[3]) / 2;
      var half = st.size / 2;
      var introRunning = st.introStart >= 0;
      var elapsed = introRunning ? (now - st.introStart) / 1000 : 0;
      var spread = introRunning ? easeOutQuint(clamp(elapsed / INTRO_SPREAD, 0, 1)) : 1;
      var appear = introRunning ? clamp(elapsed / INTRO_FADE, 0, 1) : 1;
      for (var i = 0; i < count; i++) {
        var it = st.items[i];
        var u = p + offsetOf(i, count);
        if (introRunning) u = st.front + wrapSigned(u - st.front) * spread;
        var pos = sample(u);
        var x = pos[0];
        var y = pos[1];
        var d = clamp((y - st.yMid) / st.yHalf, -1, 1);
        var w = (d + 1) / 2;
        var scale = 1 + depth * (FRONT_GROW * w - BACK_SHRINK * (1 - w));
        var opacity = 1 - depth * BACK_DIM * (1 - w);
        if (introRunning) {
          scale *= 0.7 + 0.3 * appear;
          opacity *= appear * appear * (3 - 2 * appear);
        }
        var sx = (x - cx) * st.scale + st.width / 2 - half;
        var sy = (y - cy) * st.scale + st.height / 2 - half;
        var rot = cfg.alignToPath ? heading(u) : 0;
        var z = depth > 0 ? (d <= 0 ? 10 + Math.round((d + 1) * 80) : 110 + Math.round(d * 80)) : 1;
        if (i === st.hoverIndex) z += 200;
        write(
          it,
          't',
          'transform',
          'translate3d(' + sx.toFixed(2) + 'px, ' + sy.toFixed(2) + 'px, 0px)' + (rot ? ' rotate(' + rot.toFixed(2) + 'deg)' : '') + ' scale(' + scale.toFixed(4) + ')'
        );
        write(it, 'o', 'opacity', opacity > 0.999 ? '' : opacity.toFixed(3));
        write(it, 'z', 'zIndex', String(z));
      }
      if (introRunning) applyDash(easeOutQuint(clamp(elapsed / INTRO_SPREAD, 0, 1)));
    }

    function frame(now) {
      st.raf = 0;
      if (st.destroyed) return;
      var cfg = config.current;
      var dt = st.last ? clamp((now - st.last) / 1000, 0, 0.1) : 0;
      st.last = now;
      var busy = false;
      if (st.lut && st.scale && st.introStart === -1 && !st.introDone && st.visible) {
        if (cfg.intro && !st.reduced) {
          st.introStart = now;
        } else {
          st.introDone = true;
        }
        root.removeAttribute('data-intro');
      }
      if (st.introStart >= 0) {
        if ((now - st.introStart) / 1000 >= INTRO_SPREAD) {
          st.introStart = -2;
          st.introDone = true;
          applyDash(1);
        } else {
          busy = true;
        }
      }
      var want = cfg.paused || st.reduced ? 0 : st.hovered ? clamp(cfg.hoverSpeed, 0, 1) : 1;
      if (st.speed !== want) {
        st.speed += (want - st.speed) * (1 - Math.exp(-dt / 0.35));
        if (Math.abs(st.speed - want) < 0.002) st.speed = want;
        busy = true;
      }
      if (st.speed > 0 && cfg.duration > 0) {
        st.lap += (dt * st.speed) / cfg.duration;
        busy = true;
      }
      if (st.drag && st.drag.active) {
        busy = true;
      } else if (st.seek) {
        st.seek.t = Math.min(1, st.seek.t + dt / st.seek.dur);
        var e = st.seek.t < 0.5 ? 4 * Math.pow(st.seek.t, 3) : 1 - Math.pow(-2 * st.seek.t + 2, 3) / 2;
        st.manual = st.seek.from + st.seek.delta * e;
        if (st.seek.t >= 1) st.seek = null;
        busy = true;
      } else if (st.glide) {
        st.manual += st.glide * dt;
        st.glide *= Math.exp(-dt / 0.7);
        if (Math.abs(st.glide) < 0.0004) st.glide = 0;
        busy = true;
      }
      render(now);
      var whole = Math.floor(st.lap);
      if (whole) st.lap -= whole;
      if (!st.drag && !st.seek) st.manual -= Math.floor(st.manual);
      if (busy && st.visible && !st.destroyed) st.raf = requestAnimationFrame(frame);
    }

    function wake() {
      if (st.raf || st.destroyed || !st.visible) return;
      st.last = 0;
      st.raf = requestAnimationFrame(frame);
    }

    function local(e) {
      var r = root.getBoundingClientRect();
      var k = root.offsetWidth ? r.width / root.offsetWidth || 1 : 1;
      return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
    }

    function dragRate() {
      if (!st.lut || !st.scale) return 0;
      var a = sample(st.front - 3 / SAMPLES);
      var b = sample(st.front + 3 / SAMPLES);
      var along = ((b[0] - a[0]) / (6 / SAMPLES)) * st.scale;
      var floor = st.length * st.scale * 0.35;
      return Math.abs(along) < floor ? Math.sign(along || 1) * floor : along;
    }

    function itemIndex(target) {
      var el = target instanceof Element ? target.closest('[data-orbit-item]') : null;
      return el && root.contains(el) ? Number(el.getAttribute('data-orbit-item')) : -1;
    }

    function bringToFront(index) {
      if (!st.lut || index < 0) return;
      var u = progress() + offsetOf(index, st.items.length);
      var delta = wrapSigned(st.front - u);
      st.glide = 0;
      st.seek = { from: st.manual, delta: delta, t: 0, dur: 0.45 + Math.abs(delta) * 1.4 };
      wake();
    }

    function onEnter() {
      st.hovered = true;
      wake();
    }

    function onLeave() {
      st.hovered = false;
      st.hoverIndex = -1;
      wake();
    }

    function onOver(e) {
      var index = itemIndex(e.target);
      if (index !== st.hoverIndex) {
        st.hoverIndex = index;
        if (st.lut) render(performance.now());
      }
    }

    function onDown(e) {
      var cfg = config.current;
      if (!cfg.draggable || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target instanceof Element && e.target.closest('[data-orbit-center]')) return;
      var xy = local(e);
      st.drag = { id: e.pointerId, x: xy[0], y: xy[1], active: false, samples: [], rate: dragRate(), anchor: 0, manual: 0 };
    }

    function onMove(e) {
      var d = st.drag;
      if (!d || e.pointerId !== d.id) return;
      var xy = local(e);
      var x = xy[0];
      var y = xy[1];
      var along = x - d.x;
      if (!d.active) {
        if (Math.abs(along) < DRAG_THRESHOLD) return;
        if (Math.abs(y - d.y) > Math.abs(along)) {
          st.drag = null;
          return;
        }
        d.active = true;
        d.anchor = along;
        d.manual = st.manual;
        st.seek = null;
        st.glide = 0;
        try {
          root.setPointerCapture(e.pointerId);
        } catch (err) {}
        root.setAttribute('data-dragging', '');
      }
      if (d.rate) st.manual = d.manual + (along - d.anchor) / d.rate;
      var now = performance.now();
      d.samples.push([now, along]);
      while (d.samples.length > 2 && now - d.samples[0][0] > 100) d.samples.shift();
      wake();
    }

    function endDrag(e, cancelled) {
      var d = st.drag;
      if (!d || e.pointerId !== d.id) return;
      st.drag = null;
      if (!d.active) return;
      root.removeAttribute('data-dragging');
      try {
        root.releasePointerCapture(e.pointerId);
      } catch (err) {}
      var now = performance.now();
      st.suppressUntil = now + 400;
      var s = d.samples;
      if (!cancelled && s.length > 1 && d.rate) {
        var t0 = s[0][0], a0 = s[0][1];
        var t1 = s[s.length - 1][0], a1 = s[s.length - 1][1];
        if (t1 > t0 && now - t1 < 80) st.glide = clamp((((a1 - a0) / (t1 - t0)) * 1000) / d.rate, -3, 3);
      }
      wake();
    }

    function onUp(e) { endDrag(e, false); }
    function onCancel(e) { endDrag(e, true); }

    function activate(index) {
      var cfg = config.current;
      if (index < 0) return;
      if (cfg.clickToFront) bringToFront(index);
      if (cfg.onItemClick) cfg.onItemClick(index, cfg.sources[index]);
    }

    function onClick(e) {
      if (performance.now() < st.suppressUntil) {
        e.preventDefault();
        e.stopPropagation();
        st.suppressUntil = 0;
        return;
      }
      activate(itemIndex(e.target));
    }

    function onKey(e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var index = itemIndex(e.target);
      if (index < 0) return;
      e.preventDefault();
      activate(index);
    }

    function onFocus(e) {
      var index = itemIndex(e.target);
      if (index >= 0 && config.current.clickToFront && e.target instanceof Element && e.target.matches(':focus-visible'))
        bringToFront(index);
    }

    function onMotion() {
      st.reduced = !!(query && query.matches);
      wake();
    }

    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('pointerover', onOver);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onCancel);
    root.addEventListener('lostpointercapture', onCancel);
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    root.addEventListener('focusin', onFocus);
    if (query && query.addEventListener) query.addEventListener('change', onMotion);

    var resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(function () {
        layout();
        render(performance.now());
        wake();
      });
      resizeObserver.observe(root);
    }

    var intersection = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersection = new IntersectionObserver(
        function (entries) {
          st.visible = entries[entries.length - 1].isIntersecting;
          if (st.visible) wake();
        },
        { threshold: 0.05 }
      );
      intersection.observe(root);
    }

    function onVisibility() {
      if (!document.hidden) wake();
    }
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', wake);

    function refresh() {
      collect();
      build();
      layout();
      render(performance.now());
      wake();
    }

    function destroy() {
      st.destroyed = true;
      if (st.raf) cancelAnimationFrame(st.raf);
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointerover', onOver);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onCancel);
      root.removeEventListener('lostpointercapture', onCancel);
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKey);
      root.removeEventListener('focusin', onFocus);
      if (query && query.removeEventListener) query.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', wake);
      if (resizeObserver) resizeObserver.disconnect();
      if (intersection) intersection.disconnect();
    }

    return { refresh: refresh, wake: wake, destroy: destroy };
  }

  /* ---------------- builder (replaces the React render) ---------------- */

  var DEFAULTS = {
    images: [],
    altPrefix: 'Orbiting image',
    shape: 'ellipse',
    customPath: undefined,
    baseWidth: 1400,
    radiusX: 700,
    radiusY: 170,
    radius: 300,
    starPoints: 5,
    starInnerRatio: 0.5,
    rotation: -8,
    duration: 40,
    itemSize: 64,
    direction: 'normal',
    fill: true,
    width: '100%',
    height: 'auto',
    className: '',
    showPath: false,
    pathColor: 'rgba(128,128,128,0.35)',
    pathWidth: 2,
    pathDash: 0,
    easing: 'linear',
    paused: false,
    depth: 0.5,
    itemRadius: 12,
    shadow: 0.3,
    hoverScale: 1.08,
    hoverSpeed: 0.3,
    draggable: true,
    clickToFront: true,
    onItemClick: undefined,
    alignToPath: false,
    intro: true,
    centerContent: undefined
  };

  var uid = 0;

  function esc(value) {
    return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function pathFor(o) {
    var center = o.baseWidth / 2;
    switch (o.shape) {
      case 'circle': return generateCirclePath(center, center, o.radius);
      case 'ellipse': return generateEllipsePath(center, center, o.radiusX, o.radiusY);
      case 'square': return generateSquarePath(center, center, o.radius * 2);
      case 'rectangle': return generateRectanglePath(center, center, o.radiusX * 2, o.radiusY * 2);
      case 'triangle': return generateTrianglePath(center, center, o.radius * 2);
      case 'star': return generateStarPath(center, center, o.radius, o.radius * o.starInnerRatio, o.starPoints);
      case 'heart': return generateHeartPath(center, center, o.radius * 2);
      case 'infinity': return generateInfinityPath(center, center, o.radiusX * 2, o.radiusY * 2);
      case 'wave': return generateWavePath(center, center, o.radiusX * 2, o.radiusY, 3);
      case 'custom': return o.customPath || generateCirclePath(center, center, o.radius);
      default: return generateEllipsePath(center, center, o.radiusX, o.radiusY);
    }
  }

  function OrbitImages(container, options) {
    var o = Object.assign({}, DEFAULTS, options || {});
    var center = o.baseWidth / 2;
    var path = pathFor(o);
    var items = o.images.map(function (image, index) {
      return typeof image === 'string'
        ? { src: image, alt: o.altPrefix + ' ' + (index + 1) }
        : { src: image.src, alt: image.alt != null ? image.alt : o.altPrefix + ' ' + (index + 1) };
    });
    var interactive = !!o.onItemClick;
    var layered = o.depth > 0 && !!o.centerContent;
    var clipId = 'orbit-clip-' + (++uid);
    var transform = 'rotate(' + o.rotation + ' ' + center + ' ' + center + ')';
    var autoHeight = o.height === 'auto' || o.height === undefined;

    var root = document.createElement('div');
    root.className = ('orbit-container ' + o.className).trim();
    root.style.width = toCssLength(o.width);
    if (!autoHeight) root.style.height = toCssLength(o.height);
    if (autoHeight) root.style.aspectRatio = String(estimateAspect(o));
    root.style.setProperty('--orbit-radius', typeof o.itemRadius === 'number' ? (o.itemRadius / Math.max(1, o.itemSize)) * 100 + '%' : o.itemRadius);
    root.style.setProperty('--orbit-shadow', String(clamp(o.shadow, 0, 1)));
    root.style.setProperty('--orbit-hover-scale', String(o.hoverScale));
    if (!interactive) root.setAttribute('aria-hidden', 'true');
    if (o.intro) root.setAttribute('data-intro', '');
    if (o.draggable) root.setAttribute('data-draggable', '');

    var html = '';
    html += '<svg class="orbit-path-svg" data-orbit-svg="" preserveAspectRatio="none" style="z-index:0;' + (o.showPath ? '' : 'visibility:hidden;') + '" aria-hidden="true">' +
      '<path data-orbit-path="" data-orbit-stroke="" d="' + esc(path) + '" fill="none" stroke="' + esc(o.pathColor) + '" stroke-linecap="round" transform="' + transform + '"></path></svg>';
    if (o.showPath && layered) {
      html += '<svg class="orbit-path-svg" data-orbit-svg="" preserveAspectRatio="none" style="z-index:105" aria-hidden="true">' +
        '<defs><clipPath id="' + clipId + '" clipPathUnits="userSpaceOnUse"><rect data-orbit-clip=""></rect></clipPath></defs>' +
        '<g clip-path="url(#' + clipId + ')"><path data-orbit-stroke="" d="' + esc(path) + '" fill="none" stroke="' + esc(o.pathColor) + '" stroke-linecap="round" transform="' + transform + '"></path></g></svg>';
    }
    items.forEach(function (item, index) {
      html += '<div class="orbit-item" data-orbit-item="' + index + '"' +
        (o.clickToFront || interactive ? ' data-clickable=""' : '') +
        (interactive ? ' role="button" tabindex="0" aria-label="' + esc(item.alt) + '"' : '') + '>' +
        '<div class="orbit-item-inner"><img src="' + esc(item.src) + '" alt="' + esc(item.alt) + '" draggable="false" decoding="async" class="orbit-image"></div></div>';
    });
    root.innerHTML = html;

    if (o.centerContent) {
      var centerBox = document.createElement('div');
      centerBox.className = 'orbit-center-content';
      centerBox.setAttribute('data-orbit-center', '');
      centerBox.appendChild(o.centerContent);
      root.appendChild(centerBox);
    }

    var config = {
      current: {
        baseWidth: o.baseWidth,
        rotation: o.rotation,
        duration: o.duration,
        itemSize: o.itemSize,
        direction: o.direction,
        fill: o.fill,
        pathWidth: o.pathWidth,
        pathDash: o.pathDash,
        easing: o.easing,
        paused: o.paused,
        depth: o.depth,
        hoverScale: o.hoverScale,
        hoverSpeed: o.hoverSpeed,
        draggable: o.draggable,
        clickToFront: o.clickToFront,
        onItemClick: o.onItemClick,
        alignToPath: o.alignToPath,
        intro: o.intro,
        sources: items.map(function (item) { return item.src; })
      }
    };

    var measured = null;
    function setAspect(aspect) {
      // The size change triggers the engine's ResizeObserver, which lays everything out again.
      if (!autoHeight) return;
      if (measured !== null && Math.abs(aspect - measured) < 1e-6) return;
      measured = aspect;
      root.style.aspectRatio = String(aspect);
    }

    container.appendChild(root);
    var engine = createEngine(root, config, setAspect);
    engine.refresh();

    return {
      element: root,
      destroy: function () {
        engine.destroy();
        root.remove();
      }
    };
  }

  window.OrbitImages = OrbitImages;
})();
