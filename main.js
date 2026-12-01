(function () {
  'use strict';

  var S = window.SITE;
  var root = document.documentElement;
  root.classList.add('js');

  function $(selector, scope) { return (scope || document).querySelector(selector); }
  function $$(selector, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(selector)); }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---------- Text from config.js ---------- */
  function lookup(path) {
    return path.split('.').reduce(function (obj, key) { return obj == null ? obj : obj[key]; }, S);
  }

  $$('[data-bind]').forEach(function (node) {
    var value = lookup(node.getAttribute('data-bind'));
    if (value != null) node.textContent = value;
  });

  document.title = S.school.name + ' | Official Website';
  $('#year').textContent = new Date().getFullYear();

  var about = $('#about-text');
  S.school.about.forEach(function (paragraph) { about.appendChild(el('p', '', paragraph)); });

  function fillList(target, rows) {
    rows.forEach(function (row) {
      var wrapper = el('div');
      wrapper.appendChild(el('dt', '', row.label));
      wrapper.appendChild(el('dd', '', row.value));
      target.appendChild(wrapper);
    });
  }

  fillList($('#about-facts'), S.school.facts);
  fillList($('#me-details'), S.me.details);

  /* ---------- Images: find the real file, or show a pink placeholder ---------- */
  function placeholder(label, big) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#ff8cc6"/><stop offset="1" stop-color="#e0058c"/></linearGradient></defs>' +
      '<rect width="600" height="600" fill="url(#g)"/>' +
      '<circle cx="470" cy="130" r="140" fill="#fff" fill-opacity=".14"/>' +
      '<circle cx="90" cy="520" r="170" fill="#fff" fill-opacity=".12"/>' +
      '<text x="300" y="330" text-anchor="middle" font-family="Courier New,monospace" font-size="190" fill="#fff">' + big + '</text>' +
      '<text x="300" y="410" text-anchor="middle" font-family="Arial,sans-serif" font-size="30" fill="#fff" fill-opacity=".9">' + label + '</text>' +
      '<text x="300" y="460" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" fill="#fff" fill-opacity=".75">your picture goes here</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function tryLoad(url) {
    return new Promise(function (resolve) {
      var probe = new Image();
      probe.onload = function () { resolve(true); };
      probe.onerror = function () { resolve(false); };
      probe.src = encodeURI(url);
    });
  }

  // base is either a path without an extension ("images/grade7/1") or a full file name.
  function resolveImage(base, fallback, extraExts) {
    var hasExt = /\.[A-Za-z0-9]{3,4}$/.test(base);
    var candidates = hasExt ? [base] : S.exts.concat(extraExts || []).map(function (ext) { return base + '.' + ext; });
    var index = 0;
    function next() {
      if (index >= candidates.length) return Promise.resolve({ src: fallback, real: false });
      var url = candidates[index++];
      return tryLoad(url).then(function (ok) { return ok ? { src: encodeURI(url), real: true } : next(); });
    }
    return next();
  }

  function resolveSet(set, label) {
    var count = set.files && set.files.length ? set.files.length : set.count;
    var jobs = [];
    for (var i = 0; i < count; i++) {
      (function (n) {
        var base = set.files && set.files.length ? set.folder + '/' + set.files[n] : set.folder + '/' + (n + 1);
        var title = (set.titles && set.titles[n]) || label;
        var alt = (set.titles && set.titles[n]) || label + ' picture ' + (n + 1);
        jobs.push(
          resolveImage(base, placeholder(label, String(n + 1))).then(function (result) {
            return { src: result.src, real: result.real, title: title, alt: alt };
          })
        );
      })(i);
    }
    return Promise.all(jobs);
  }

  /* ---------- Logo and profile photo ---------- */
  var logoPlaceholder = (function () {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8cc6"/><stop offset="1" stop-color="#e0058c"/></linearGradient></defs>' +
      '<rect width="200" height="200" fill="url(#g)"/>' +
      '<text x="100" y="118" text-anchor="middle" font-family="Courier New,monospace" font-size="64" fill="#fff">LOGO</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  })();

  resolveImage(S.logo, logoPlaceholder, ['svg', 'SVG']).then(function (result) {
    $$('.logo-img').forEach(function (img) { img.src = result.src; });
    var icon = document.createElement('link');
    icon.rel = 'icon';
    icon.href = result.src;
    document.head.appendChild(icon);
  });

  resolveImage(S.profilePhoto, '').then(function (result) {
    if (!result.real) return;
    var figure = $('#me-photo');
    $('img', figure).src = result.src;
    figure.hidden = false;
  });

  /* ---------- Picture viewer ---------- */
  var lb = $('#lightbox');
  var lbImg = $('.lb-img', lb);
  var lbCaption = $('.lb-caption', lb);
  var lbPrev = $('.lb-prev', lb);
  var lbNext = $('.lb-next', lb);
  var lbState = { items: [], index: 0, opener: null };

  function showSlide() {
    var item = lbState.items[lbState.index];
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    lbCaption.textContent = item.title + '  ·  ' + (lbState.index + 1) + ' / ' + lbState.items.length;
    var single = lbState.items.length < 2;
    lbPrev.hidden = single;
    lbNext.hidden = single;
  }

  function openViewer(items, index) {
    lbState.items = items;
    lbState.index = index;
    lbState.opener = document.activeElement;
    showSlide();
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    $('.lb-close', lb).focus();
  }

  function closeViewer() {
    lb.hidden = true;
    lbImg.removeAttribute('src');
    document.body.style.overflow = '';
    if (lbState.opener && lbState.opener.focus) {
      try { lbState.opener.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function step(delta) {
    var n = lbState.items.length;
    if (n < 2) return;
    lbState.index = (lbState.index + delta + n) % n;
    showSlide();
  }

  $('.lb-close', lb).addEventListener('click', closeViewer);
  lbPrev.addEventListener('click', function () { step(-1); });
  lbNext.addEventListener('click', function () { step(1); });
  lb.addEventListener('click', function (event) {
    if (event.target === lb) closeViewer();
  });
  document.addEventListener('keydown', function (event) {
    if (lb.hidden) return;
    if (event.key === 'Escape') closeViewer();
    else if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'ArrowRight') step(1);
  });

  var touchX = null;
  lb.addEventListener('touchstart', function (event) { touchX = event.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (event) {
    if (touchX === null) return;
    var dx = event.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* ---------- Orbit galleries (Grade 7 to Grade 10) ---------- */
  var orbitsHost = $('#orbits');
  var gradeData = [];
  var orbitInstances = [];
  var mobile = window.matchMedia('(max-width: 700px)');

  function orbitOptions() {
    return mobile.matches
      ? { radiusX: 330, radiusY: 190, itemSize: 175, rotation: -4 }
      : { radiusX: 520, radiusY: 150, itemSize: 150, rotation: -6 };
  }

  function buildOrbits() {
    orbitInstances.forEach(function (instance) { instance.destroy(); });
    orbitInstances = [];
    var layout = orbitOptions();

    gradeData.forEach(function (entry) {
      var center = el('div', 'orbit-center');
      center.appendChild(el('small', '', 'Grade'));
      center.appendChild(el('strong', '', entry.grade.number));

      var instance = OrbitImages(entry.host, {
        images: entry.items.map(function (item) { return { src: item.src, alt: item.alt }; }),
        shape: 'ellipse',
        radiusX: layout.radiusX,
        radiusY: layout.radiusY,
        itemSize: layout.itemSize,
        rotation: layout.rotation,
        duration: 45,
        depth: 0.6,
        itemRadius: 18,
        shadow: 0.45,
        hoverScale: 1.1,
        showPath: true,
        pathColor: 'rgba(255,255,255,0.5)',
        pathDash: 7,
        centerContent: center,
        onItemClick: function (index) { openViewer(entry.items, index); }
      });
      orbitInstances.push(instance);
    });
  }

  function addCard(grade) {
    var card = el('article', 'orbit-card reveal');
    card.id = grade.key;
    var head = el('div', 'orbit-card-head');
    head.appendChild(el('h3', '', grade.label));
    head.appendChild(el('span', '', grade.count + ' pictures'));
    var host = el('div', 'orbit-host');
    card.appendChild(head);
    card.appendChild(host);
    card.appendChild(el('p', 'orbit-hint', 'Drag to spin · click a picture to view it'));
    orbitsHost.appendChild(card);
    return host;
  }

  var hosts = S.grades.map(addCard);
  Promise.all(S.grades.map(function (grade) { return resolveSet(grade, grade.label); })).then(function (sets) {
    gradeData = S.grades.map(function (grade, i) {
      return { grade: grade, host: hosts[i], items: sets[i] };
    });
    buildOrbits();
    var onChange = function () { buildOrbits(); };
    if (mobile.addEventListener) mobile.addEventListener('change', onChange);
    else if (mobile.addListener) mobile.addListener(onChange);
  });

  /* ---------- TESDA and Lumi grids ---------- */
  function buildGrid(set, hostSelector, contain) {
    var host = $(hostSelector);
    resolveSet(set, set.label).then(function (items) {
      items.forEach(function (item, index) {
        var tile = el('button', 'tile reveal' + (contain ? ' contain' : ''));
        tile.type = 'button';
        tile.setAttribute('aria-label', 'Open ' + item.title);
        var img = el('img');
        img.src = item.src;
        img.alt = item.alt;
        img.loading = 'lazy';
        img.decoding = 'async';
        tile.appendChild(img);
        tile.appendChild(el('span', 'tile-num', String(index + 1)));
        if (set.titles && set.titles[index]) tile.appendChild(el('span', 'tile-title', set.titles[index]));
        tile.addEventListener('click', function () { openViewer(items, index); });
        host.appendChild(tile);
        observeReveal(tile);
      });
    });
  }

  buildGrid(S.tesda, '#tesda-grid', true);

  /* ---------- Lumi games: cards that open a link ---------- */
  function safeUrl(value) {
    try {
      var url = new URL(String(value).trim(), window.location.href);
      return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
    } catch (e) {
      return '';
    }
  }

  function buildLinks(games, hostSelector) {
    var host = $(hostSelector);
    games.forEach(function (game, index) {
      var href = safeUrl(game.url);
      var card = el(href ? 'a' : 'div', 'game reveal' + (href ? '' : ' game-off'));
      if (href) {
        card.href = href;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
        card.setAttribute('aria-label', 'Open ' + (game.title || 'game ' + (index + 1)) + ' in a new tab');
      }
      var top = el('div', 'game-top');
      top.appendChild(el('span', 'game-num', String(index + 1)));
      card.appendChild(top);
      if (game.image) {
        var img = el('img', 'game-img');
        img.src = encodeURI(game.image);
        img.alt = '';
        img.loading = 'lazy';
        img.onerror = function () { img.remove(); };
        card.appendChild(img);
      }
      card.appendChild(el('h3', 'game-title', game.title || 'Lumi Game ' + (index + 1)));
      if (game.note) card.appendChild(el('p', 'game-note', game.note));
      card.appendChild(el('span', 'game-play', href ? 'Play ▸' : 'Link coming soon'));
      host.appendChild(card);
      observeReveal(card);
    });
  }

  if (S.lumi.games && S.lumi.games.length) {
    buildLinks(S.lumi.games, '#lumi-grid');
    $('#lumi .section-lead').textContent = 'Click a game to open it in a new tab.';
    $('#lumi-grid').classList.add('games');
  } else {
    buildGrid(S.lumi, '#lumi-grid', false);
  }

  /* ---------- Videos: files from your computer, YouTube, or a plain link ---------- */
  function youtubeId(url) {
    var m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/.exec(url);
    return m ? m[1] : '';
  }

  function buildVideos(videos) {
    var host = $('#videos-grid');
    videos.forEach(function (video, index) {
      var title = video.title || 'Video ' + (index + 1);
      var source = String(video.src || '').trim();
      var card = el('article', 'video-card reveal');
      var frame = el('div', 'video-frame');
      var ytId = youtubeId(source);
      var isFile = /\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*)?$/i.test(source);
      var link = '';

      if (ytId) {
        var iframe = el('iframe');
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + ytId;
        iframe.title = title;
        iframe.loading = 'lazy';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.appendChild(iframe);
        link = 'https://www.youtube.com/watch?v=' + ytId;
      } else if (isFile) {
        var player = el('video');
        player.controls = true;
        player.preload = 'metadata';
        player.setAttribute('playsinline', '');
        if (video.poster) player.poster = encodeURI(video.poster);
        player.src = /^https?:/i.test(source) ? source : encodeURI(source);
        player.addEventListener('error', function () {
          frame.innerHTML = '';
          frame.appendChild(el('p', 'video-missing', 'Video not found. Check the file name and that it is inside the "videos" folder.'));
        });
        frame.appendChild(player);
      } else {
        var href = safeUrl(source);
        frame.classList.add('video-linkonly');
        if (href) {
          var open = el('a', 'btn', 'Watch video ▸');
          open.href = href;
          open.target = '_blank';
          open.rel = 'noopener noreferrer';
          frame.appendChild(open);
        } else {
          frame.appendChild(el('p', 'video-missing', 'No video yet.'));
        }
      }

      card.appendChild(frame);
      var info = el('div', 'video-info');
      info.appendChild(el('h3', '', title));
      if (video.note) info.appendChild(el('p', '', video.note));
      if (link) {
        var yt = el('a', 'video-yt', 'Open on YouTube');
        yt.href = link;
        yt.target = '_blank';
        yt.rel = 'noopener noreferrer';
        info.appendChild(yt);
      }
      card.appendChild(info);
      host.appendChild(card);
      observeReveal(card);
    });
  }

  if (S.videos && S.videos.length) {
    $('#videos').hidden = false;
    buildVideos(S.videos);
  } else {
    var videoNav = $('#nav-videos');
    if (videoNav) videoNav.remove();
  }

  /* ---------- Scroll reveal and active nav link ---------- */
  var revealObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 })
    : null;

  function observeReveal(node) {
    if (revealObserver) revealObserver.observe(node);
    else node.classList.add('in');
  }

  $$('.reveal').forEach(observeReveal);

  var links = $$('.nav-links a');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (section) { spy.observe(section); });
  }

  /* ---------- CRT landing screen ---------- */
  CRTWarp($('#crt'), {
    color: '#fe00b7',
    backgroundColor: '#120f17',
    mask: 'aperture',
    curvature: 0.25,
    persistence: 0.4
  });
})();
