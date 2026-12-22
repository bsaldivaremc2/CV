/* ==========================================================================
   Cerebrium-Inspired Interactive Animation Engine — Bryan Saldivar, PhD
   Self-contained vanilla JS (no module/CORS issues on file:// index.html).
   ========================================================================== */
(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', function () {
    initScrambleText();
    initSplitTitlesAndReveals();
    initHeaderAndMobileNav();
    initHeroHoldExperience();
    initInteractiveDots();
    initSegmentedControls();
    initFeatureScrollSpy();
    initRangeChart();
    initWorldMap();
    initTerminal();
    initTelemetryChart();
    initGlassSpotlight();
    initProjectVisualsAndFilter();
    initCarousel();
    initSkillSearch();
    initModalsAndToasts();
  });

  /* ------------------------------------------------------------------------
     1. Scramble Text Effect (Cerebrium Button Hover Signature)
     ------------------------------------------------------------------------ */
  function initScrambleText() {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/+';
    var buttons = document.querySelectorAll('.btn, [data-scramble-parent]');
    buttons.forEach(function (btn) {
      var target = btn.querySelector('.scramble-text');
      if (!target) return;
      var original = target.textContent;
      target.dataset.original = original;
      var rafId = null;

      btn.addEventListener('mouseenter', function () {
        if (prefersReducedMotion) return;
        if (rafId) cancelAnimationFrame(rafId);
        var frame = 0;
        var totalFrames = Math.max(12, original.length * 1.4);

        function tick() {
          frame++;
          var revealCount = Math.floor((frame / totalFrames) * original.length);
          var out = '';
          for (var i = 0; i < original.length; i++) {
            var ch = original[i];
            if (ch === ' ' || i < revealCount) {
              out += ch;
            } else {
              out += chars[Math.floor(Math.random() * chars.length)];
            }
          }
          target.textContent = out;
          if (frame < totalFrames) {
            rafId = requestAnimationFrame(tick);
          } else {
            target.textContent = original;
          }
        }
        rafId = requestAnimationFrame(tick);
      });

      btn.addEventListener('mouseleave', function () {
        if (rafId) cancelAnimationFrame(rafId);
        target.textContent = original;
      });
    });
  }

  /* ------------------------------------------------------------------------
     2. Split-Title Word Masks & Scroll Reveals
     ------------------------------------------------------------------------ */
  function initSplitTitlesAndReveals() {
    var splitEls = document.querySelectorAll('[data-split-title]');
    splitEls.forEach(function (el) {
      var wordIdx = 0;
      function wrapTextNodes(node) {
        if (node.nodeType === 3) {
          var parts = node.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              var mask = document.createElement('span');
              mask.className = 'split-word-mask';
              var inner = document.createElement('span');
              inner.className = 'split-word';
              inner.style.setProperty('--delay', (wordIdx * 55) + 'ms');
              inner.textContent = part;
              wordIdx++;
              mask.appendChild(inner);
              frag.appendChild(mask);
            }
          });
          node.parentNode.replaceChild(frag, node);
        } else if (node.nodeType === 1 && node.tagName !== 'BR') {
          Array.prototype.slice.call(node.childNodes).forEach(wrapTextNodes);
        }
      }
      wrapTextNodes(el);
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: '0px 0px 40px 0px' });

    document.querySelectorAll('[data-split-title], .reveal-up').forEach(function (el) {
      observer.observe(el);
    });

    // Ensure hero titles animate immediately
    setTimeout(function () {
      document.querySelectorAll('.hero-section [data-split-title], .hero-section .reveal-up').forEach(function (el) {
        el.classList.add('is-visible');
      });
    }, 90);
  }

  /* ------------------------------------------------------------------------
     3. Adaptive Header (Dark/Light Surface Switching) & Mobile Drawer
     ------------------------------------------------------------------------ */
  function initHeaderAndMobileNav() {
    var header = document.getElementById('site-header');
    var navLinks = document.querySelectorAll('.nav-link');
    var sections = document.querySelectorAll('[data-nav-section]');

    function onScroll() {
      var sy = window.scrollY;
      if (header) {
        header.classList.toggle('is-scrolled', sy > 32);
      }

      // Active nav link highlight
      var currentId = '';
      sections.forEach(function (sec) {
        var r = sec.getBoundingClientRect();
        if (r.top <= 180) {
          currentId = sec.getAttribute('data-nav-section');
        }
      });
      navLinks.forEach(function (link) {
        var target = link.getAttribute('href').replace('#', '');
        link.classList.toggle('is-active', target === currentId);
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Mobile drawer
    var openBtn = document.getElementById('mobile-menu-open');
    var closeBtn = document.getElementById('mobile-menu-close');
    var drawer = document.getElementById('mobile-drawer');
    if (openBtn && drawer) {
      openBtn.addEventListener('click', function () {
        drawer.classList.add('is-open');
      });
    }
    if (closeBtn && drawer) {
      closeBtn.addEventListener('click', function () {
        drawer.classList.remove('is-open');
      });
    }
    if (drawer) {
      drawer.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          drawer.classList.remove('is-open');
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Hero Custom SVG Ring Cursor + Click-and-Hold Warp Experience
     ------------------------------------------------------------------------ */
  function initHeroHoldExperience() {
    var hero = document.getElementById('hero');
    var cursor = document.getElementById('hero-cursor');
    var ring = document.getElementById('hero-cursor-progress');
    var holdWords = document.querySelectorAll('.hero-hold-word');
    var holdPill = document.getElementById('hero-hold-pill');
    if (!hero) return;

    var CIRC = 2 * Math.PI * 51; // 320.44
    var cx = window.innerWidth * 0.65;
    var cy = window.innerHeight * 0.42;
    var tx = cx, ty = cy;
    var insideHero = false;
    var isHolding = false;
    var holdProgress = 0;

    function isInteractiveTarget(el) {
      return !!(el && el.closest('a, button, input, .modal-backdrop, .site-header'));
    }

    hero.addEventListener('pointerenter', function () {
      insideHero = true;
      if (cursor) cursor.classList.add('is-visible');
    });

    hero.addEventListener('pointerleave', function () {
      insideHero = false;
      if (cursor && !isHolding) cursor.classList.remove('is-visible');
    });

    window.addEventListener('pointermove', function (e) {
      tx = e.clientX;
      ty = e.clientY;
      if (cursor && insideHero) {
        var overBtn = isInteractiveTarget(e.target);
        cursor.classList.toggle('is-visible', !overBtn || isHolding);
      }
    }, { passive: true });

    function startHold(e) {
      if (e && e.button !== undefined && e.button !== 0) return;
      isHolding = true;
      document.body.classList.add('is-hero-holding');
      if (window.CerebriumBG) window.CerebriumBG.setHold(1);
    }

    function endHold() {
      if (!isHolding) return;
      isHolding = false;
      document.body.classList.remove('is-hero-holding');
      if (window.CerebriumBG) window.CerebriumBG.setHold(0);
      if (cursor && !insideHero) cursor.classList.remove('is-visible');
    }

    hero.addEventListener('pointerdown', function (e) {
      if (isInteractiveTarget(e.target) && !e.target.closest('#hero-hold-pill')) return;
      startHold(e);
    });

    if (holdPill) {
      holdPill.addEventListener('pointerdown', function (e) {
        e.stopPropagation();
        startHold(e);
      });
    }

    window.addEventListener('pointerup', endHold);
    window.addEventListener('pointercancel', endHold);
    window.addEventListener('blur', endHold);

    function updateHoldWords(p) {
      holdWords.forEach(function (w, idx) {
        var segStart = idx * 0.31 + 0.06;
        var segEnd = segStart + 0.30;
        var active = isHolding && p >= segStart && (idx === holdWords.length - 1 ? true : p < segEnd);
        var passed = isHolding && idx < holdWords.length - 1 && p >= segEnd;
        w.classList.toggle('is-active', active);
        w.classList.toggle('is-passed', passed);
      });
    }

    function loop() {
      cx += (tx - cx) * 0.16;
      cy += (ty - cy) * 0.16;

      if (cursor) {
        cursor.style.transform = 'translate3d(' + (cx - 56) + 'px,' + (cy - 56) + 'px,0)';
      }

      if (isHolding) {
        holdProgress = Math.min(1, holdProgress + 0.013);
      } else {
        holdProgress = Math.max(0, holdProgress - 0.045);
      }

      if (ring) {
        ring.style.strokeDashoffset = (CIRC * (1 - holdProgress)).toFixed(2);
      }

      updateHoldWords(holdProgress);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------------
     5. Interactive Mouse-Reactive Dot Matrix Canvases (c-interactive-dots)
     ------------------------------------------------------------------------ */
  function initInteractiveDots() {
    var canvases = document.querySelectorAll('.dots-canvas');
    canvases.forEach(function (canvas) {
      var ctx = canvas.getContext('2d');
      if (!ctx) return;
      var parent = canvas.parentElement;
      var isDark = canvas.dataset.theme === 'dark';
      var mouse = { x: -9999, y: -9999, active: false };
      var dots = [];
      var w = 0, h = 0, dpr = 1;

      function buildGrid() {
        var rect = parent.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = Math.max(1, rect.width);
        h = Math.max(1, rect.height);
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        dots = [];
        var gap = w < 640 ? 28 : 26;
        for (var y = gap * 0.6; y < h; y += gap) {
          for (var x = gap * 0.6; x < w; x += gap) {
            dots.push({ ox: x, oy: y, x: x, y: y, vx: 0, vy: 0 });
          }
        }
      }

      parent.addEventListener('pointermove', function (e) {
        var rect = parent.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
        mouse.active = true;
      }, { passive: true });

      parent.addEventListener('pointerleave', function () {
        mouse.active = false;
      });

      window.addEventListener('resize', buildGrid);
      buildGrid();

      var visible = false;
      var io = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }, { threshold: 0.01 });
      io.observe(parent);

      function draw(now) {
        if (visible) {
          var t = now * 0.0014;
          ctx.clearRect(0, 0, w, h);
          var radius = 155;

          for (var i = 0; i < dots.length; i++) {
            var d = dots[i];
            var dx = mouse.x - d.ox;
            var dy = mouse.y - d.oy;
            var dist = Math.sqrt(dx * dx + dy * dy);
            var influence = mouse.active && dist < radius ? (1 - dist / radius) : 0;

            var targetX = d.ox;
            var targetY = d.oy;
            if (influence > 0) {
              var angle = Math.atan2(dy, dx);
              var push = Math.sin(influence * Math.PI * 0.5) * 16;
              targetX -= Math.cos(angle) * push;
              targetY -= Math.sin(angle) * push;
            }

            d.vx = (d.vx + (targetX - d.x) * 0.14) * 0.78;
            d.vy = (d.vy + (targetY - d.y) * 0.14) * 0.78;
            d.x += d.vx;
            d.y += d.vy;

            var wave = Math.sin(d.ox * 0.012 + d.oy * 0.01 - t) * 0.5 + 0.5;
            var r = 1.35 + wave * 0.55 + influence * 2.4;

            if (influence > 0.05) {
              ctx.fillStyle = isDark
                ? 'rgba(84, 240, 204, ' + (0.32 + influence * 0.62).toFixed(2) + ')'
                : 'rgba(14, 124, 102, ' + (0.28 + influence * 0.68).toFixed(2) + ')';
            } else {
              ctx.fillStyle = isDark
                ? 'rgba(234, 230, 222, ' + (0.09 + wave * 0.10).toFixed(2) + ')'
                : 'rgba(18, 20, 28, ' + (0.11 + wave * 0.10).toFixed(2) + ')';
            }

            ctx.beginPath();
            ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);
    });
  }

  /* ------------------------------------------------------------------------
     6. Sliding Pill Segmented Controls (c-segmented-controls)
     ------------------------------------------------------------------------ */
  function positionIndicator(control) {
    var active = control.querySelector('.segmented-control__btn.is-active');
    var ind = control.querySelector('.segmented-control__indicator');
    if (!active || !ind) return;
    ind.style.width = active.offsetWidth + 'px';
    ind.style.height = active.offsetHeight + 'px';
    ind.style.transform = 'translate(' + active.offsetLeft + 'px, ' + active.offsetTop + 'px)';
  }

  function initSegmentedControls() {
    var controls = document.querySelectorAll('.segmented-control');
    controls.forEach(function (ctrl) {
      var btns = ctrl.querySelectorAll('.segmented-control__btn');
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          btns.forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          positionIndicator(ctrl);
          ctrl.dispatchEvent(new CustomEvent('segment-change', {
            detail: { value: btn.dataset.value }
          }));
        });
      });
      positionIndicator(ctrl);
    });

    function repositionAll() {
      controls.forEach(positionIndicator);
    }

    window.addEventListener('resize', repositionAll);
    window.addEventListener('orientationchange', function () {
      setTimeout(repositionAll, 120);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(repositionAll);
    }
    setTimeout(repositionAll, 150);
  }

  /* ------------------------------------------------------------------------
     7. Sticky Scroll-Spy Feature Index
     ------------------------------------------------------------------------ */
  function initFeatureScrollSpy() {
    var navItems = document.querySelectorAll('.feature-nav-item');
    var cards = document.querySelectorAll('.feature-card');
    if (!navItems.length || !cards.length) return;

    navItems.forEach(function (item) {
      item.addEventListener('click', function () {
        var target = document.getElementById(item.dataset.target);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var id = entry.target.id;
          navItems.forEach(function (btn) {
            btn.classList.toggle('is-active', btn.dataset.target === id);
          });
        }
      });
    }, { threshold: 0.45 });

    cards.forEach(function (c) { io.observe(c); });
  }

  /* ------------------------------------------------------------------------
     8. CARD 1: Animated Range Comparison Chart
     ------------------------------------------------------------------------ */
  function initRangeChart() {
    var container = document.getElementById('range-bars-container');
    var seg = document.getElementById('range-segment');
    if (!container || !seg) return;

    var datasets = {
      platform: [
        { title: 'Fake Audio Detection Coverage', sub: 'AASIST & XLS-R (Cyberette)', value: '128 langs', pct: 96, highlight: true },
        { title: 'Automated Test Suite', sub: 'Unit & Integration Coverage', value: '600+ tests', pct: 88, highlight: false },
        { title: 'Production Microservices', sub: 'FastAPI · Azure App Service', value: '30+ APIs', pct: 74, highlight: false },
        { title: 'Professional AI & IT Experience', sub: 'Research, Engineering & Teaching', value: '15 years', pct: 64, highlight: false }
      ],
      benchmarks: [
        { title: 'BBVA Datachallenge 2022', sub: '3rd place / 730 participants', value: 'Top 0.4%', pct: 98, highlight: true },
        { title: 'TOEFL iBT English Fluency', sub: 'Spanish (Native) · English (Fluent)', value: '103 / 120', pct: 86, highlight: false },
        { title: 'UPCH Master in S&T Policy', sub: 'CONCYTEC Scholarship', value: '3.46 / 4.0', pct: 84, highlight: false },
        { title: 'UTP Telecom Engineering', sub: 'Graduated 2nd in Class · #1 10th Sem', value: 'Rank #2', pct: 91, highlight: false }
      ]
    };

    var hasEntered = false;
    var currentKey = 'platform';

    function renderBars(key, animate) {
      currentKey = key;
      var items = datasets[key] || datasets.platform;
      container.innerHTML = '';
      items.forEach(function (item) {
        var row = document.createElement('div');
        row.className = 'range-row' + (item.highlight ? ' is-highlight' : '');
        row.innerHTML =
          '<div class="range-row__header">' +
            '<div><span class="range-row__title">' + item.title + '</span><span class="range-row__sub">' + item.sub + '</span></div>' +
            '<span class="range-row__val">' + item.value + '</span>' +
          '</div>' +
          '<div class="range-track"><div class="range-fill" data-pct="' + item.pct + '"></div></div>';
        container.appendChild(row);
      });

      requestAnimationFrame(function () {
        setTimeout(function () {
          container.querySelectorAll('.range-fill').forEach(function (fill) {
            fill.style.width = (animate ? fill.dataset.pct : 0) + '%';
          });
        }, 45);
      });
    }

    renderBars('platform', false);

    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !hasEntered) {
        hasEntered = true;
        renderBars(currentKey, true);
      }
    }, { threshold: 0.25 });
    io.observe(container);

    seg.addEventListener('segment-change', function (e) {
      hasEntered = true;
      renderBars(e.detail.value, true);
    });
  }

  /* ------------------------------------------------------------------------
     9. CARD 2: Animated Interactive Dotted World Map (10 Countries, 4 Continents)
     ------------------------------------------------------------------------ */
  function initWorldMap() {
    var canvas = document.getElementById('world-map-canvas');
    var tooltip = document.getElementById('map-tooltip');
    var chipsWrap = document.getElementById('map-country-chips');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 10 countries from cv.pdf (lon, lat)
    var hubs = [
      { id: 'PE', name: 'Peru', lon: -77.0, lat: -12.0, primary: true, info: 'UPCH Research & Lead Teacher · UTP BSc (#2 in class) · CONCYTEC Scholar · Netcare & Sistemas UNI' },
      { id: 'ES', name: 'Spain', lon: 2.17, lat: 41.38, primary: true, info: 'Postdoc at IRB Barcelona (Drug Discovery GenAI) · Marie Curie PhD at URV Tarragona' },
      { id: 'IT', name: 'Italy', lon: 12.5, lat: 41.9, primary: true, info: 'Pi School of AI Fellow — IR baby monitor heartbeat detection for startup' },
      { id: 'NL', name: 'Netherlands', lon: 4.9, lat: 52.37, primary: false, info: 'European academic & professional collaboration hub' },
      { id: 'PL', name: 'Poland', lon: 21.0, lat: 52.23, primary: false, info: 'International research & engineering collaboration' },
      { id: 'KR', name: 'South Korea', lon: 126.97, lat: 37.56, primary: false, info: 'Asia-Pacific academic & technology experience' },
      { id: 'US', name: 'United States', lon: -98.5, lat: 39.8, primary: false, info: 'International AI engineering & global cloud ecosystem' },
      { id: 'CA', name: 'Canada', lon: -79.4, lat: 43.65, primary: false, info: 'North American academic & professional experience' },
      { id: 'MX', name: 'Mexico', lon: -99.13, lat: 19.43, primary: false, info: 'Latin American AI & data science collaboration' },
      { id: 'EC', name: 'Ecuador', lon: -78.5, lat: -0.18, primary: false, info: 'Andean regional professional & academic experience' }
    ];

    var arcs = [
      ['PE', 'ES'], ['ES', 'IT'], ['ES', 'NL'], ['ES', 'PL'],
      ['ES', 'KR'], ['PE', 'US'], ['US', 'CA'], ['PE', 'MX'],
      ['PE', 'EC'], ['US', 'ES']
    ];

    // Simplified continent polygons (lon/lat) for crisp dotted silhouette
    var landPolys = [
      // North America
      [[-165,62],[-140,70],[-115,68],[-95,62],[-80,55],[-62,48],[-70,40],[-80,26],[-88,21],[-84,10],[-92,15],[-106,20],[-115,32],[-125,48],[-145,60]],
      // South America
      [[-80,10],[-68,11],[-52,4],[-35,-6],[-38,-18],[-48,-28],[-58,-38],[-68,-54],[-74,-46],[-72,-20],[-81,-4]],
      // Europe
      [[-10,36],[-9,44],[2,51],[8,54],[14,55],[24,60],[30,68],[42,66],[42,50],[32,45],[22,38],[14,40],[4,43],[-5,36]],
      // Africa
      [[-17,15],[-6,35],[10,37],[32,31],[42,12],[50,11],[40,-10],[32,-26],[20,-35],[12,-18],[8,4],[-8,5]],
      // Asia
      [[34,42],[44,58],[70,68],[115,72],[150,64],[142,46],[130,36],[122,31],[114,22],[104,10],[96,18],[80,8],[68,24],[56,26],[46,16],[36,30]],
      // Australia
      [[114,-22],[130,-12],[144,-14],[153,-26],[148,-38],[132,-34],[116,-34]]
    ];

    function pointInPoly(lon, lat, poly) {
      var inside = false;
      for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        var xi = poly[i][0], yi = poly[i][1];
        var xj = poly[j][0], yj = poly[j][1];
        var intersect = ((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi + 0.0001) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    }

    function isLand(lon, lat) {
      for (var p = 0; p < landPolys.length; p++) {
        if (pointInPoly(lon, lat, landPolys[p])) return true;
      }
      return false;
    }

    var mapDots = [];
    for (var lat = -54; lat <= 72; lat += 4.2) {
      for (var lon = -168; lon <= 165; lon += 4.2) {
        if (isLand(lon, lat)) {
          mapDots.push({ lon: lon, lat: lat });
        }
      }
    }

    var hubMap = {};
    hubs.forEach(function (h) { hubMap[h.id] = h; });

    // Build clickable country chips
    if (chipsWrap) {
      chipsWrap.innerHTML = '';
      hubs.forEach(function (h) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'map-country-chip';
        btn.textContent = h.name;
        btn.dataset.id = h.id;
        btn.addEventListener('mouseenter', function () { setActiveHub(h); });
        btn.addEventListener('click', function () {
          setActiveHub(activeHub && activeHub.id === h.id ? null : h);
        });
        btn.addEventListener('mouseleave', function () { setActiveHub(null); });
        chipsWrap.appendChild(btn);
      });
    }

    var w = 0, h = 0, dpr = 1;
    function project(lon, lat) {
      var isCompact = w < 460;
      var padX = w * 0.04;
      var padTop = isCompact ? h * 0.08 : h * 0.16;
      var padBot = isCompact ? h * 0.08 : h * 0.16;
      var x = padX + ((lon + 172) / 342) * (w - padX * 2);
      var y = padTop + ((76 - lat) / 136) * (h - padTop - padBot);
      return { x: x, y: y };
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) {
        rect = canvas.parentElement.getBoundingClientRect();
      }
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resize);
    resize();

    var activeHub = null;
    function setActiveHub(hub) {
      activeHub = hub;
      if (chipsWrap) {
        chipsWrap.querySelectorAll('.map-country-chip').forEach(function (ch) {
          ch.classList.toggle('is-active', !!(hub && ch.dataset.id === hub.id));
        });
      }
      if (!tooltip) return;
      if (hub) {
        var stageW = canvas.parentElement ? canvas.parentElement.clientWidth : w;
        var pos = project(hub.lon, hub.lat);
        var halfTip = Math.min(125, stageW * 0.44);
        var tx = canvas.offsetLeft + pos.x;
        var ty = canvas.offsetTop + pos.y;
        tooltip.style.left = Math.max(halfTip, Math.min(stageW - halfTip, tx)) + 'px';
        tooltip.style.top = Math.max(82, ty - 8) + 'px';
        tooltip.innerHTML = '<div class="map-tooltip__country">' + hub.name + '</div><div>' + hub.info + '</div>';
        tooltip.classList.add('is-visible');
      } else {
        tooltip.classList.remove('is-visible');
      }
    }

    canvas.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var found = null;
      var minD = 26;
      hubs.forEach(function (hb) {
        var p = project(hb.lon, hb.lat);
        var d = Math.hypot(p.x - mx, p.y - my);
        if (d < minD) { minD = d; found = hb; }
      });
      setActiveHub(found);
    });

    canvas.addEventListener('pointerleave', function () {
      setActiveHub(null);
    });

    var visible = false;
    var io = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
    }, { threshold: 0.05 });
    io.observe(canvas);

    function draw(now) {
      if (visible) {
        var t = now * 0.001;
        ctx.clearRect(0, 0, w, h);

        // Subtle light dots for continents over dark transparent canvas
        ctx.fillStyle = 'rgba(241, 239, 233, 0.24)';
        for (var i = 0; i < mapDots.length; i++) {
          var p = project(mapDots[i].lon, mapDots[i].lat);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Animated Bezier flight arcs
        for (var a = 0; a < arcs.length; a++) {
          var from = project(hubMap[arcs[a][0]].lon, hubMap[arcs[a][0]].lat);
          var to = project(hubMap[arcs[a][1]].lon, hubMap[arcs[a][1]].lat);
          var mx = (from.x + to.x) * 0.5;
          var my = (from.y + to.y) * 0.5 - Math.min(75, Math.hypot(to.x - from.x, to.y - from.y) * 0.25);

          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.quadraticCurveTo(mx, my, to.x, to.y);
          ctx.strokeStyle = 'rgba(241, 239, 233, 0.20)';
          ctx.lineWidth = 1.1;
          ctx.stroke();

          // Travelling glowing pulse along arc
          var prog = (t * 0.32 + a * 0.17) % 1;
          var inv = 1 - prog;
          var px = inv * inv * from.x + 2 * inv * prog * mx + prog * prog * to.x;
          var py = inv * inv * from.y + 2 * inv * prog * my + prog * prog * to.y;

          ctx.beginPath();
          ctx.arc(px, py, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = '#54f0cc';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(px, py, 7.0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(84, 240, 204, 0.26)';
          ctx.fill();
        }

        // Pulsing country hub nodes
        for (var k = 0; k < hubs.length; k++) {
          var hb = hubs[k];
          var pt = project(hb.lon, hb.lat);
          var isAct = activeHub && activeHub.id === hb.id;
          var pulse = (Math.sin(t * 2.8 + k * 0.9) * 0.5 + 0.5);

          ctx.beginPath();
          ctx.arc(pt.x, pt.y, (hb.primary ? 9 : 6) + pulse * 7, 0, Math.PI * 2);
          ctx.fillStyle = isAct
            ? 'rgba(84, 240, 204, 0.38)'
            : (hb.primary ? 'rgba(84, 240, 204, 0.22)' : 'rgba(241, 239, 233, 0.14)');
          ctx.fill();

          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isAct ? 5.8 : (hb.primary ? 4.4 : 3.4), 0, Math.PI * 2);
          ctx.fillStyle = (isAct || hb.primary) ? '#54f0cc' : '#ffffff';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
          ctx.fillStyle = '#050609';
          ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  /* ------------------------------------------------------------------------
     10. CARD 3: Live Interactive Terminal Simulator (c-feature-card-terminal)
     ------------------------------------------------------------------------ */
  function initTerminal() {
    var body = document.getElementById('terminal-body');
    var seg = document.getElementById('terminal-segment');
    var replayBtn = document.getElementById('terminal-replay');
    var titleEl = document.getElementById('terminal-title');
    if (!body || !seg) return;

    var scripts = {
      cyberette: {
        title: 'bryan@azure-acr — cyberette-explainability-v3',
        lines: [
          { cls: 'term-cmd', text: 'bryan@cyberette % az acr build --registry cyberette --deploy-all v3' },
          { cls: 'term-dim', text: '' },
          { cls: 'term-ok', text: '✓  Packaged 30+ pip-installable FastAPI microservices' },
          { cls: 'term-ok', text: '✓  Bound Azure Key Vault secrets & Managed Identities' },
          { cls: 'term-ok', text: '✓  pytest suites passed: 614 / 614 unit & integration tests' },
          { cls: 'term-dim', text: '' },
          { cls: 'term-dim', text: 'Active Multi-Modal Explainability Pipelines:' },
          { cls: 'term-bar', text: '  [IMG] InsightFace · RT-DETR · GroundingDINO · YOLO11    [ONLINE]' },
          { cls: 'term-bar', text: '  [AUD] faster-whisper · CoNeTTE · AASIST/XLS-R (128 lng) [ONLINE]' },
          { cls: 'term-bar', text: '  [VID] YOLO11 + ByteTrack + Gemini Narrative Engine      [ONLINE]' },
          { cls: 'term-dim', text: '' },
          { cls: 'term-ok', text: '✓  Azure App Service rollout healthy — latency p50=142ms' }
        ]
      },
      mcp: {
        title: 'bryan@hpc-node — mcp-agent-runtime (NDA)',
        lines: [
          { cls: 'term-cmd', text: 'bryan@hpc-cluster % docker compose up mcp-agent-orchestrator' },
          { cls: 'term-dim', text: '' },
          { cls: 'term-ok', text: '✓  Mounted Model Context Protocol (MCP) tool servers' },
          { cls: 'term-ok', text: '✓  Initialized LangGraph agent loop + FAISS RAG index' },
          { cls: 'term-ok', text: '✓  Allocated HPC container compute workers (Python 3.12)' },
          { cls: 'term-dim', text: '' },
          { cls: 'term-dim', text: 'Tool-Augmented Execution Trace:' },
          { cls: 'term-bar', text: '  step 1/3  [██████████░░░░░░░░░░░░]  mcp::schema_lookup  0.14s' },
          { cls: 'term-bar', text: '  step 2/3  [██████████████████░░░░]  mcp::hpc_eval_run   0.82s' },
          { cls: 'term-bar', text: '  step 3/3  [██████████████████████]  verify_and_synth    1.19s' },
          { cls: 'term-dim', text: '' },
          { cls: 'term-ok', text: '✓  Agent workflow converged (NDA confidential product)' }
        ]
      },
      diffusion: {
        title: 'bryan@irb-hpc — dual-target-inhibitor-gen',
        lines: [
          { cls: 'term-cmd', text: 'bryan@irb-barcelona % singularity exec --nv pytorch.sif train_ldm.py --targets 2' },
          { cls: 'term-dim', text: '' },
          { cls: 'term-ok', text: '✓  Loaded hVAE molecular latent space + GPT-2 tokenizer' },
          { cls: 'term-ok', text: '✓  Contrastive dual-target binding objective initialized' },
          { cls: 'term-dim', text: '' },
          { cls: 'term-dim', text: 'HPC Training Logs (Latent Diffusion + Transformers):' },
          { cls: 'term-bar', text: '  Epoch 1/3 [████████░░░░░░░░░░░░░░] 34%  loss=1.28  bind_dual=0.61' },
          { cls: 'term-bar', text: '  Epoch 2/3 [███████████████░░░░░░░] 71%  loss=0.74  bind_dual=0.83' },
          { cls: 'term-bar', text: '  Epoch 3/3 [██████████████████████] 100% loss=0.41  bind_dual=0.92' },
          { cls: 'term-dim', text: '' },
          { cls: 'term-ok', text: '✓  Novel dual-target chemical entities saved · Poster AIDD 2025' }
        ]
      }
    };

    var timers = [];
    var currentMode = 'cyberette';

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    function runScript(mode) {
      clearTimers();
      currentMode = mode;
      var sc = scripts[mode] || scripts.cyberette;
      if (titleEl) titleEl.textContent = sc.title;
      body.innerHTML = '';

      sc.lines.forEach(function (line, idx) {
        var div = document.createElement('div');
        div.className = 'term-line ' + line.cls;
        div.textContent = line.text || '\u00A0';
        body.appendChild(div);

        var t = setTimeout(function () {
          div.classList.add('is-shown');
          if (idx === sc.lines.length - 1) {
            var cur = document.createElement('span');
            cur.className = 'term-cursor';
            div.appendChild(cur);
          }
        }, idx * 140 + 80);
        timers.push(t);
      });
    }

    var started = false;
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !started) {
        started = true;
        runScript(currentMode);
      }
    }, { threshold: 0.2 });
    io.observe(body);

    seg.addEventListener('segment-change', function (e) {
      started = true;
      runScript(e.detail.value);
    });

    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        runScript(currentMode);
      });
    }
  }

  /* ------------------------------------------------------------------------
     11. CARD 4: Live Interactive Multi-Series Telemetry Chart (c-animated-chart)
     ------------------------------------------------------------------------ */
  function initTelemetryChart() {
    var canvas = document.getElementById('telemetry-chart-canvas');
    var seg = document.getElementById('chart-segment');
    var readout = document.getElementById('chart-readout');
    if (!canvas || !seg) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var chartData = {
      career: {
        labels: ['2010', '2012', '2016', '2018', '2020', '2022', '2024', '2026'],
        notes: [
          'Network & SQL Admin (Sistemas UNI)',
          'Virtualization Eng (Netcare) · BSc #2',
          'MSc S&T Policy (UPCH) · Innovation',
          'CV Research Asst (UPCH) · 2 IEEE Papers',
          'Marie Curie PhD (URV) · Pi School IT',
          'IJMS SARS-CoV-2 · BBVA #3/730 · Patent',
          'Postdoc IRB Barcelona · PhD Awarded',
          'AI Engineer (MCP) · Lead DS (Cyberette)'
        ],
        s1: { name: 'Production AI', color: '#54f0cc', vals: [18, 28, 42, 58, 70, 82, 91, 99] },
        s2: { name: 'Research & Bio', color: '#ffffff', vals: [12, 22, 48, 68, 84, 92, 97, 94] },
        s3: { name: 'Teaching & Lead', color: '#8a94b0', vals: [10, 18, 35, 45, 55, 68, 85, 96] }
      },
      domains: {
        labels: ['GenAI', 'Agents/MCP', 'Vision/XAI', 'Audio AI', 'AutoML', 'NLP', 'Cloud/HPC'],
        notes: [
          'Latent Diffusion, hVAE, GANs, GPT-2, Contrastive',
          'MCP, LangChain, LangGraph, FAISS RAG, Tool Calling',
          'YOLO11, RT-DETR, GroundingDINO, InsightFace, SHAP',
          'faster-whisper, CoNeTTE, AASIST, XLS-R (128 langs)',
          'XGBoost, AutoGluon, MLjar, TPOT, TabPFN, MLflow',
          'Embeddings, Patent Mining, Summarization, CoT',
          'Azure App Service/ACR, GCP Vertex, Docker, Singularity'
        ],
        s1: { name: 'Peak Depth', color: '#54f0cc', vals: [96, 95, 97, 93, 94, 90, 95] },
        s2: { name: 'Prod Deployed', color: '#ffffff', vals: [88, 92, 95, 91, 90, 85, 94] },
        s3: { name: 'Research Pub', color: '#8a94b0', vals: [95, 80, 92, 82, 86, 88, 84] }
      },
      pipeline: {
        labels: ['Ingest', 'Face/Obj', 'Audio XAI', 'Deepfake', 'Track+LLM', 'SHAP/CAM', 'API Out'],
        notes: [
          'FastAPI async media ingestion & Azure Key Vault auth',
          'InsightFace + RT-DETR + GroundingDINO + YOLO11',
          'faster-whisper STT + CoNeTTE + wav2vec2-SER',
          'AASIST & XLS-R fake audio detection (128 languages)',
          'ByteTrack temporal tracking + Gemini auto-narratives',
          'SHAP, Grad-CAM & saliency attribution layers',
          '600+ tests verified · 30+ Azure App Service endpoints'
        ],
        s1: { name: 'P90 Confidence', color: '#54f0cc', vals: [99, 95, 92, 96, 93, 94, 99] },
        s2: { name: 'P50 Fidelity', color: '#ffffff', vals: [96, 91, 88, 92, 87, 90, 97] },
        s3: { name: 'Test Coverage', color: '#8a94b0', vals: [94, 89, 86, 90, 85, 88, 96] }
      }
    };

    var mode = 'career';
    var animProg = 0;
    var hoverIdx = -1;
    var w = 0, h = 0, dpr = 1;

    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resize);
    resize();

    function updateHoverFromPointer(e) {
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var isNarrow = w < 440;
      var padL = isNarrow ? 30 : 42;
      var padR = isNarrow ? 14 : 24;
      var data = chartData[mode];
      var n = data.labels.length;
      var ratio = Math.max(0, Math.min(1, (mx - padL) / Math.max(1, w - padL - padR)));
      hoverIdx = Math.round(ratio * (n - 1));
      updateReadout();
    }

    canvas.addEventListener('pointermove', updateHoverFromPointer);
    canvas.addEventListener('pointerdown', updateHoverFromPointer);

    canvas.addEventListener('pointerleave', function () {
      hoverIdx = -1;
      updateReadout();
    });

    function updateReadout() {
      if (!readout) return;
      var data = chartData[mode];
      var idx = hoverIdx >= 0 ? hoverIdx : data.labels.length - 1;
      readout.innerHTML =
        '<span><strong>' + data.labels[idx] + '</strong> — ' + data.notes[idx] + '</span>' +
        '<span>' + data.s1.name + ': <strong>' + data.s1.vals[idx] + '%</strong> · ' + data.s2.name + ': <strong>' + data.s2.vals[idx] + '%</strong></span>';
    }

    seg.addEventListener('segment-change', function (e) {
      mode = e.detail.value;
      animProg = 0;
      hoverIdx = -1;
      updateReadout();
    });
    updateReadout();

    var visible = false;
    var io = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && animProg === 0) animProg = 0.01;
    }, { threshold: 0.15 });
    io.observe(canvas);

    function drawSpline(pts, color, fillAlpha, baseY) {
      if (pts.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var i = 0; i < pts.length - 1; i++) {
        var xc = (pts[i].x + pts[i + 1].x) * 0.5;
        var yc = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
      }
      var last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      if (fillAlpha > 0) {
        ctx.lineTo(last.x, baseY);
        ctx.lineTo(pts[0].x, baseY);
        ctx.closePath();
        var grad = ctx.createLinearGradient(0, 20, 0, baseY);
        grad.addColorStop(0, color + '36');
        grad.addColorStop(1, color + '00');
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }

    function draw(now) {
      if (visible) {
        if (animProg < 1) animProg = Math.min(1, animProg + 0.032);
        var ease = 1 - Math.pow(1 - animProg, 3);
        var t = now * 0.002;

        ctx.clearRect(0, 0, w, h);
        var isNarrow = w < 440;
        var padL = isNarrow ? 30 : 42;
        var padR = isNarrow ? 14 : 24;
        var padT = 22;
        var padB = isNarrow ? 48 : 34;
        var plotW = w - padL - padR;
        var plotH = h - padT - padB;
        var data = chartData[mode];
        var n = data.labels.length;

        // Gridlines
        ctx.font = (isNarrow ? '9px' : '10px') + ' "Helvetica Neue", Helvetica, Arial, sans-serif';
        ctx.fillStyle = 'rgb(255, 255, 255)';
        for (var g = 0; g <= 4; g++) {
          var gy = padT + (plotH * g) / 4;
          ctx.beginPath();
          ctx.moveTo(padL, gy);
          ctx.lineTo(w - padR, gy);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillText((100 - g * 25) + '', isNarrow ? 4 : 10, gy + 3);
        }

        // X Labels
        for (var i = 0; i < n; i++) {
          var lx = padL + (plotW * i) / (n - 1);
          ctx.fillStyle = i === hoverIdx ? '#54f0cc' : 'rgb(255, 255, 255)';
          if (isNarrow) {
            ctx.save();
            ctx.translate(lx, h - padB + 14);
            ctx.rotate(-0.48);
            ctx.textAlign = 'right';
            ctx.fillText(data.labels[i], 0, 0);
            ctx.restore();
          } else {
            ctx.textAlign = 'center';
            ctx.fillText(data.labels[i], lx, h - 12);
          }
        }
        ctx.textAlign = 'left';

        var seriesList = [data.s3, data.s2, data.s1];
        seriesList.forEach(function (sr, sIdx) {
          var pts = sr.vals.map(function (val, i) {
            var x = padL + (plotW * i) / (n - 1);
            var wave = Math.sin(t + i * 0.7 + sIdx) * 1.2;
            var v = val * ease + wave * ease;
            var y = padT + plotH * (1 - Math.min(100, Math.max(0, v)) / 100);
            return { x: x, y: y };
          });
          drawSpline(pts, sr.color, sIdx === 2 ? 0.25 : 0, h - padB);

          // Points
          pts.forEach(function (p, i) {
            if (i === hoverIdx || (hoverIdx < 0 && i === n - 1)) {
              ctx.beginPath();
              ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2);
              ctx.fillStyle = sr.color + '30';
              ctx.fill();
              ctx.beginPath();
              ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
              ctx.fillStyle = sr.color;
              ctx.fill();
            }
          });
        });

        // Vertical hover scrub hairline
        if (hoverIdx >= 0) {
          var hx = padL + (plotW * hoverIdx) / (n - 1);
          ctx.beginPath();
          ctx.setLineDash([4, 4]);
          ctx.moveTo(hx, padT);
          ctx.lineTo(hx, h - padB);
          ctx.strokeStyle = 'rgba(84, 240, 204, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  /* ------------------------------------------------------------------------
     12. Mouse Spotlight on Dark Frosted Glass Cards
     ------------------------------------------------------------------------ */
  function initGlassSpotlight() {
    document.querySelectorAll('.glass-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    });
  }

  /* ------------------------------------------------------------------------
     13. Project Cards Live Micro-Canvas Visuals + Segmented Filter
     ------------------------------------------------------------------------ */
  function initProjectVisualsAndFilter() {
    var seg = document.getElementById('projects-segment');
    var cards = document.querySelectorAll('.project-card');

    if (seg) {
      seg.addEventListener('segment-change', function (e) {
        var cat = e.detail.value;
        cards.forEach(function (c) {
          var cats = (c.dataset.category || '').split(' ');
          var show = cat === 'all' || cats.indexOf(cat) !== -1;
          c.classList.toggle('is-hidden', !show);
        });
      });
    }

    // Procedural live micro-animations for each project card canvas
    var vizCanvases = document.querySelectorAll('.project-viz-canvas');
    var vizStates = [];

    vizCanvases.forEach(function (cvs) {
      var ctx = cvs.getContext('2d');
      if (!ctx) return;
      var st = { cvs: cvs, ctx: ctx, type: cvs.dataset.viz, visible: false, w: 320, h: 175 };
      function resizeOne() {
        var r = cvs.parentElement.getBoundingClientRect();
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        st.w = Math.max(10, r.width);
        st.h = Math.max(10, r.height);
        cvs.width = Math.floor(st.w * dpr);
        cvs.height = Math.floor(st.h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      window.addEventListener('resize', resizeOne);
      resizeOne();

      var io = new IntersectionObserver(function (entries) {
        st.visible = entries[0].isIntersecting;
      }, { threshold: 0.05 });
      io.observe(cvs);
      vizStates.push(st);
    });

    function animateViz(now) {
      var t = now * 0.0018;
      for (var i = 0; i < vizStates.length; i++) {
        var s = vizStates[i];
        if (!s.visible) continue;
        var ctx = s.ctx, w = s.w, h = s.h;
        ctx.clearRect(0, 0, w, h);

        if (s.type === 'multimodal') {
          // Audio deepfake spectrum + detection box
          var bars = 28;
          var bw = (w - 48) / bars;
          for (var b = 0; b < bars; b++) {
            var amp = (Math.sin(t * 2.5 + b * 0.45) * 0.4 + Math.cos(t * 1.4 - b * 0.3) * 0.3 + 0.5);
            var bh = 16 + amp * (h * 0.56);
            ctx.fillStyle = b % 5 === 0 ? '#54f0cc' : 'rgba(219,229,237,0.35)';
            ctx.fillRect(24 + b * bw, h * 0.82 - bh, bw - 3, bh);
          }
          // Animated YOLO/InsightFace bounding box
          var bx = w * 0.54 + Math.sin(t * 0.9) * 18;
          var by = h * 0.22 + Math.cos(t * 1.1) * 8;
          ctx.strokeStyle = '#54f0cc';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(bx, by, 72, 54);
          ctx.fillStyle = '#54f0cc';
          ctx.font = '9px "Helvetica Neue", Helvetica, Arial, sans-serif';
          ctx.fillText('XAI 0.98', bx + 4, by - 4);
        } else if (s.type === 'molecules') {
          // Dual-target molecular latent graph
          var nodes = [
            { x: w * 0.24, y: h * 0.52, r: 9, c: '#54f0cc', lbl: 'T1' },
            { x: w * 0.76, y: h * 0.52, r: 9, c: '#22d3ee', lbl: 'T2' },
            { x: w * 0.5, y: h * 0.34, r: 6, c: '#ffffff' },
            { x: w * 0.42, y: h * 0.62, r: 5, c: '#9efae3' },
            { x: w * 0.58, y: h * 0.62, r: 5, c: '#9efae3' },
            { x: w * 0.5, y: h * 0.76, r: 4, c: '#dbe5ed' }
          ];
          var edges = [[0,2],[0,3],[1,2],[1,4],[2,3],[2,4],[3,4],[3,5],[4,5]];
          ctx.strokeStyle = 'rgba(158, 250, 227, 0.45)';
          ctx.lineWidth = 1.4;
          edges.forEach(function (e) {
            var n1 = nodes[e[0]], n2 = nodes[e[1]];
            var dy1 = Math.sin(t + e[0]) * 4, dy2 = Math.sin(t + e[1]) * 4;
            ctx.beginPath();
            ctx.moveTo(n1.x, n1.y + dy1);
            ctx.lineTo(n2.x, n2.y + dy2);
            ctx.stroke();
          });
          nodes.forEach(function (nd, idx) {
            var ny = nd.y + Math.sin(t + idx) * 4;
            ctx.beginPath();
            ctx.arc(nd.x, ny, nd.r + 5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(84,240,204,0.16)';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(nd.x, ny, nd.r, 0, Math.PI * 2);
            ctx.fillStyle = nd.c;
            ctx.fill();
          });
        } else if (s.type === 'timeseries') {
          // Multi-sensor breast cancer waveform + evolutionary peaks
          for (var ch = 0; ch < 3; ch++) {
            ctx.beginPath();
            for (var x = 18; x < w - 18; x += 4) {
              var y = h * (0.34 + ch * 0.18) + Math.sin(x * 0.045 + t * (1.8 + ch * 0.4) + ch) * 14 * Math.cos(x * 0.015);
              if (x === 18) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = ch === 1 ? '#54f0cc' : (ch === 0 ? 'rgba(219,229,237,0.55)' : 'rgba(34,211,238,0.65)');
            ctx.lineWidth = ch === 1 ? 2.2 : 1.4;
            ctx.stroke();
          }
        } else if (s.type === 'shap') {
          // BBVA Datachallenge SHAP waterfall bars
          var feats = [0.78, -0.32, 0.62, 0.48, -0.22, 0.36];
          var mid = w * 0.46;
          feats.forEach(function (v, idx) {
            var anim = Math.sin(t * 1.4 + idx) * 0.08 + v;
            var bw2 = Math.abs(anim) * (w * 0.36);
            var y = 30 + idx * 21;
            ctx.fillStyle = anim >= 0 ? '#54f0cc' : '#586490';
            ctx.fillRect(anim >= 0 ? mid : mid - bw2, y, bw2, 12);
          });
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.beginPath();
          ctx.moveTo(mid, 22);
          ctx.lineTo(mid, h - 18);
          ctx.stroke();
        } else if (s.type === 'genomics') {
          // SARS-CoV-2 RNA sequence saliency matrix
          var cols = 18, rows = 6;
          var cw = (w - 40) / cols, ch2 = (h - 46) / rows;
          for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
              var val = Math.sin(c * 0.6 + t + r * 0.8) * 0.5 + 0.5;
              var hot = val > 0.72;
              ctx.fillStyle = hot
                ? 'rgba(84, 240, 204, ' + (0.45 + val * 0.5).toFixed(2) + ')'
                : 'rgba(179, 192, 212, ' + (0.08 + val * 0.2).toFixed(2) + ')';
              ctx.fillRect(20 + c * cw, 26 + r * ch2, cw - 3, ch2 - 3);
            }
          }
        } else if (s.type === 'mcp') {
          // MCP tool-calling agent ring topology
          var cx2 = w * 0.5, cy2 = h * 0.52;
          for (var m = 0; m < 6; m++) {
            var ang = (m / 6) * Math.PI * 2 + t * 0.35;
            var nx = cx2 + Math.cos(ang) * 76;
            var ny = cy2 + Math.sin(ang) * 46;
            ctx.beginPath();
            ctx.moveTo(cx2, cy2);
            ctx.lineTo(nx, ny);
            ctx.strokeStyle = 'rgba(84,240,204,0.42)';
            ctx.lineWidth = 1.3;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(nx, ny, 5.5, 0, Math.PI * 2);
            ctx.fillStyle = m % 2 === 0 ? '#54f0cc' : '#dbe5ed';
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(cx2, cy2, 15, 0, Math.PI * 2);
          ctx.fillStyle = '#0c3b46';
          ctx.fill();
          ctx.strokeStyle = '#54f0cc';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      requestAnimationFrame(animateViz);
    }
    requestAnimationFrame(animateViz);
  }

  /* ------------------------------------------------------------------------
     14. Horizontal Draggable, Arrow-Navigated & Auto-Oscillating Career Carousel
     ------------------------------------------------------------------------ */
  function initCarousel() {
    var vp = document.getElementById('career-carousel');
    var prevBtn = document.getElementById('carousel-prev');
    var nextBtn = document.getElementById('carousel-next');
    if (!vp) return;

    var speedPxPerSec = 42; // slow, smooth translation speed
    var dir = 1;            // 1 = left-to-right (toward right limit), -1 = inverse back to start
    var virtualPos = vp.scrollLeft;
    var isDown = false;
    var isTouching = false;
    var pauseUntil = 0;
    var needsSync = false;
    var isVisible = true;
    var startX = 0;
    var scrollLeft = 0;

    function pauseBriefly(ms) {
      pauseUntil = Math.max(pauseUntil, performance.now() + ms);
      needsSync = true;
    }

    function stepAmount() {
      var tile = vp.querySelector('.career-tile');
      return tile ? tile.offsetWidth + 20 : 380;
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        dir = -1;
        pauseBriefly(700);
        vp.scrollBy({ left: -stepAmount(), behavior: 'smooth' });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        dir = 1;
        pauseBriefly(700);
        vp.scrollBy({ left: stepAmount(), behavior: 'smooth' });
      });
    }

    vp.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button, a')) return;
      if (e.pointerType === 'touch') {
        isTouching = true;
        needsSync = true;
        return;
      }
      isDown = true;
      needsSync = true;
      vp.classList.add('is-dragging');
      startX = e.pageX - vp.offsetLeft;
      scrollLeft = vp.scrollLeft;
    });

    function endDrag() {
      if (isDown) {
        isDown = false;
        vp.classList.remove('is-dragging');
        pauseBriefly(350);
      }
      if (isTouching) {
        isTouching = false;
        pauseBriefly(600);
      }
    }

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    vp.addEventListener('pointermove', function (e) {
      if (!isDown) return;
      e.preventDefault();
      var x = e.pageX - vp.offsetLeft;
      vp.scrollLeft = scrollLeft - (x - startX) * 1.3;
      virtualPos = vp.scrollLeft;
    });

    vp.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) > 0 || e.shiftKey) {
        pauseBriefly(600);
      }
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        isVisible = entries[0].isIntersecting;
        if (isVisible) needsSync = true;
      }, { threshold: 0.01 });
      io.observe(vp);
    }

    if (!prefersReducedMotion) {
      var lastTime = performance.now();
      function tick(now) {
        var dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
        lastTime = now;

        if (isVisible && !isDown && !isTouching && now >= pauseUntil) {
          var maxScroll = vp.scrollWidth - vp.clientWidth;
          if (maxScroll > 1) {
            if (needsSync) {
              virtualPos = vp.scrollLeft;
              needsSync = false;
            }
            virtualPos += dir * speedPxPerSec * dt;
            if (virtualPos >= maxScroll) {
              virtualPos = maxScroll;
              dir = -1;
            } else if (virtualPos <= 0) {
              virtualPos = 0;
              dir = 1;
            }
            vp.scrollLeft = virtualPos;
          }
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  }

  /* ------------------------------------------------------------------------
     15. Interactive Skill Matrix Search & Highlight
     ------------------------------------------------------------------------ */
  function initSkillSearch() {
    var input = document.getElementById('skill-search');
    if (!input) return;
    var chips = document.querySelectorAll('.skill-chip');

    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      chips.forEach(function (ch) {
        if (!q) {
          ch.classList.remove('is-match', 'is-dim');
          return;
        }
        var hit = ch.textContent.toLowerCase().indexOf(q) !== -1;
        ch.classList.toggle('is-match', hit);
        ch.classList.toggle('is-dim', !hit);
      });
    });
  }

  /* ------------------------------------------------------------------------
     16. Deep-Dive Modal & Toast Notifications
     ------------------------------------------------------------------------ */
  function initModalsAndToasts() {
    var backdrop = document.getElementById('detail-modal');
    var modalTitle = document.getElementById('modal-title');
    var modalEyebrow = document.getElementById('modal-eyebrow');
    var modalBody = document.getElementById('modal-body');
    var modalTags = document.getElementById('modal-tags');
    var closeBtn = document.getElementById('modal-close');
    var toast = document.getElementById('toast');
    var toastTimer = null;

    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add('is-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toast.classList.remove('is-show');
      }, 2400);
    }

    function openModal(eyebrow, title, bodyHtml, tagsList) {
      if (!backdrop) return;
      modalEyebrow.textContent = eyebrow || 'Detail';
      modalTitle.textContent = title || '';
      modalBody.innerHTML = bodyHtml || '';
      modalTags.innerHTML = '';
      (tagsList || []).forEach(function (tg) {
        var sp = document.createElement('span');
        sp.className = 'tag-chip';
        sp.textContent = tg;
        modalTags.appendChild(sp);
      });
      backdrop.classList.add('is-open');
    }

    function closeModal() {
      if (backdrop) backdrop.classList.remove('is-open');
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) closeModal();
      });
    }
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
    });

    // Clickable project cards -> open full deep dive
    document.querySelectorAll('.project-card[data-modal-title]').forEach(function (card) {
      card.addEventListener('click', function () {
        var tags = (card.dataset.modalTags || '').split('|').filter(Boolean);
        openModal(
          card.dataset.modalEyebrow,
          card.dataset.modalTitle,
          '<p style="color:rgb(255, 255, 255);line-height:1.7;font-size:15px;">' + card.dataset.modalDesc + '</p>',
          tags
        );
      });
    });

    // Copy buttons (email, ORCID, Scopus, DOI)
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var val = btn.dataset.copy;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(function () {
            showToast('Copied: ' + val);
          }).catch(function () {
            showToast(val);
          });
        } else {
          showToast(val);
        }
      });
    });
  }
})();
