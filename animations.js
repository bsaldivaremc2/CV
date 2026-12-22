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
     13. Project Cards Live Micro-Canvas Visuals (11 Projects) + Segmented Filter
     ------------------------------------------------------------------------ */
  function initProjectVisualsAndFilter() {
    var seg = document.getElementById('projects-segment');
    var cards = document.querySelectorAll('.project-card');
    var vizCanvases = document.querySelectorAll('.project-viz-canvas');
    var vizStates = [];

    function resizeState(st) {
      var r = st.cvs.parentElement.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      st.w = r.width;
      st.h = r.height;
      st.cvs.width = Math.floor(st.w * dpr);
      st.cvs.height = Math.floor(st.h * dpr);
      st.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (seg) {
      seg.addEventListener('segment-change', function (e) {
        var cat = e.detail.value;
        cards.forEach(function (c) {
          var cats = (c.dataset.category || '').split(' ');
          var show = cat === 'all' || cats.indexOf(cat) !== -1;
          c.classList.toggle('is-hidden', !show);
        });
        requestAnimationFrame(function () {
          vizStates.forEach(function (st) {
            resizeState(st);
            if (prefersReducedMotion) renderVizFrame(st, 3.2);
          });
        });
      });
    }

    vizCanvases.forEach(function (cvs) {
      var ctx = cvs.getContext('2d');
      if (!ctx) return;
      var card = cvs.closest('.project-card');
      var st = {
        cvs: cvs,
        ctx: ctx,
        type: cvs.dataset.viz,
        visible: false,
        hovered: false,
        hoverBoost: 0,
        phase: 0,
        w: 320,
        h: 170
      };
      if (card) {
        card.addEventListener('pointerenter', function () { st.hovered = true; });
        card.addEventListener('pointerleave', function () { st.hovered = false; });
      }
      window.addEventListener('resize', function () {
        resizeState(st);
        if (prefersReducedMotion) renderVizFrame(st, 3.2);
      });
      resizeState(st);

      var io = new IntersectionObserver(function (entries) {
        st.visible = entries[0].isIntersecting;
        if (st.visible) resizeState(st);
      }, { threshold: 0.05 });
      io.observe(cvs);
      vizStates.push(st);
    });

    function drawRoundRect(ctx, x, y, w, h, r) {
      var rad = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }

    function cubicPt(p0, p1, p2, p3, u) {
      var inv = 1 - u;
      return {
        x: inv * inv * inv * p0.x + 3 * inv * inv * u * p1.x + 3 * inv * u * u * p2.x + u * u * u * p3.x,
        y: inv * inv * inv * p0.y + 3 * inv * inv * u * p1.y + 3 * inv * u * u * p2.y + u * u * u * p3.y
      };
    }

    function renderVizFrame(s, t) {
      var ctx = s.ctx, w = s.w, h = s.h;
      var boost = s.hoverBoost || 0;
      ctx.clearRect(0, 0, w, h);

      if (s.type === 'sarscov2') {
        /* 01: Diagonal glowing RNA double helix + recurrent mutation pulses + viral particles */
        var viruses = [
          { x: w * 0.16, y: h * 0.30, r: 10, sp: 7, ph: 0.4 },
          { x: w * 0.84, y: h * 0.72, r: 13, sp: 8, ph: 1.9 },
          { x: w * 0.80, y: h * 0.24, r: 8, sp: 6, ph: 3.1 },
          { x: w * 0.22, y: h * 0.78, r: 7, sp: 6, ph: 4.5 }
        ];
        viruses.forEach(function (v) {
          var vx = v.x + Math.sin(t * 0.7 + v.ph) * 4;
          var vy = v.y + Math.cos(t * 0.6 + v.ph) * 3;
          ctx.strokeStyle = 'rgba(219, 229, 237, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(vx, vy, v.r, 0, Math.PI * 2);
          ctx.stroke();
          for (var sp = 0; sp < v.sp; sp++) {
            var a = (sp / v.sp) * Math.PI * 2 + t * 0.2;
            ctx.beginPath();
            ctx.moveTo(vx + Math.cos(a) * v.r, vy + Math.sin(a) * v.r);
            ctx.lineTo(vx + Math.cos(a) * (v.r + 4.5), vy + Math.sin(a) * (v.r + 4.5));
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(vx + Math.cos(a) * (v.r + 5), vy + Math.sin(a) * (v.r + 5), 1.3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(158, 250, 227, 0.4)';
            ctx.fill();
          }
        });

        ctx.save();
        ctx.translate(w * 0.50, h * 0.52);
        ctx.rotate(-0.46);
        var len = Math.min(w, h) * 1.18;
        var amp = Math.min(w, h) * 0.14;
        var rungs = 15;
        var activeMut = Math.floor((t * 1.1) % 3);
        var mutIdx = [3, 7, 11];
        var ptsA = [], ptsB = [];

        for (var r = 0; r <= rungs; r++) {
          var frac = r / rungs;
          var yy = (frac - 0.5) * len;
          var ang = frac * Math.PI * 2.5 - t * 1.35;
          var xx = Math.sin(ang) * amp;
          var depth = Math.cos(ang);
          ptsA.push({ x: xx, y: yy, d: depth });
          ptsB.push({ x: -xx, y: yy, d: -depth });

          var mPos = mutIdx.indexOf(r);
          var isMut = mPos !== -1;
          var pulse = isMut ? (0.45 + 0.55 * (Math.sin(t * 3.2 - mPos * 1.4) * 0.5 + 0.5)) : 0;
          var isHot = isMut && mPos === activeMut;

          ctx.beginPath();
          ctx.moveTo(xx, yy);
          ctx.lineTo(-xx, yy);
          ctx.strokeStyle = isMut
            ? 'rgba(84, 240, 204, ' + (0.45 + pulse * 0.55).toFixed(2) + ')'
            : 'rgba(219, 229, 237, ' + (0.20 + Math.abs(depth) * 0.25).toFixed(2) + ')';
          ctx.lineWidth = isHot ? 2.4 : (isMut ? 1.8 : 1.1);
          ctx.stroke();

          if (isMut) {
            ctx.beginPath();
            ctx.arc(0, yy, 5.5 + pulse * 4 + boost * 2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(84, 240, 204, ' + (0.14 + pulse * 0.22).toFixed(2) + ')';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, yy, 2.8 + (isHot ? 1 : 0), 0, Math.PI * 2);
            ctx.fillStyle = isHot ? '#ffffff' : '#54f0cc';
            ctx.fill();
          }
        }

        [ptsA, ptsB].forEach(function (strand, sIdx) {
          ctx.beginPath();
          strand.forEach(function (pt, idx) {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.strokeStyle = sIdx === 0 ? '#54f0cc' : '#22d3ee';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        });
        ctx.restore();

      } else if (s.type === 'anemia') {
        /* 02: Close-up eye with revealed lower conjunctiva + tilted smartphone CV segmentation */
        var ex = w * 0.30, ey = h * 0.48;
        var ew = Math.min(w * 0.22, 74), eh = ew * 0.48;

        // Upper & lower eyelid contours
        ctx.beginPath();
        ctx.moveTo(ex - ew, ey);
        ctx.quadraticCurveTo(ex, ey - eh * 1.35, ex + ew, ey);
        ctx.quadraticCurveTo(ex, ey + eh * 1.45, ex - ew, ey);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Lower conjunctiva crescent (target region)
        ctx.beginPath();
        ctx.moveTo(ex - ew * 0.72, ey + eh * 0.30);
        ctx.quadraticCurveTo(ex, ey + eh * 1.25, ex + ew * 0.72, ey + eh * 0.30);
        ctx.quadraticCurveTo(ex, ey + eh * 0.72, ex - ew * 0.72, ey + eh * 0.30);
        ctx.fillStyle = 'rgba(84, 240, 204, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Iris & pupil
        ctx.beginPath();
        ctx.arc(ex, ey - eh * 0.08, eh * 0.56, 0, Math.PI * 2);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ex, ey - eh * 0.08, eh * 0.24, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        // Tilted smartphone on right framing the eye
        ctx.save();
        ctx.translate(w * 0.73, h * 0.54);
        ctx.rotate(-0.22);
        var pw = Math.min(w * 0.28, 92), ph = Math.min(h * 0.68, 114);
        drawRoundRect(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 10);
        ctx.fillStyle = 'rgba(12, 59, 70, 0.45)';
        ctx.fill();
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Camera lens + flash dot
        ctx.beginPath();
        ctx.arc(-pw * 0.28, -ph * 0.34, 5, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-pw * 0.12, -ph * 0.34, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#9efae3';
        ctx.fill();

        // Phone viewport screen
        var sx = -pw * 0.40, sy = -ph * 0.18, sw = pw * 0.80, sh = ph * 0.54;
        drawRoundRect(ctx, sx, sy, sw, sh, 4);
        ctx.fillStyle = 'rgba(5, 6, 9, 0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Mini eye + animated segmentation contour inside phone screen
        var mex = 0, mey = sy + sh * 0.48, mew = sw * 0.38, meh = sh * 0.26;
        ctx.beginPath();
        ctx.moveTo(mex - mew, mey);
        ctx.quadraticCurveTo(mex, mey - meh * 1.2, mex + mew, mey);
        ctx.quadraticCurveTo(mex, mey + meh * 1.35, mex - mew, mey);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(mex, mey - 1, meh * 0.45, 0, Math.PI * 2);
        ctx.strokeStyle = '#22d3ee';
        ctx.stroke();

        // Animated segmentation trace around lower eyelid
        ctx.save();
        ctx.setLineDash([5, 3]);
        ctx.lineDashOffset = -t * 14;
        ctx.beginPath();
        ctx.moveTo(mex - mew * 0.75, mey + meh * 0.25);
        ctx.quadraticCurveTo(mex, mey + meh * 1.25, mex + mew * 0.75, mey + meh * 0.25);
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // Sweeping vertical CV scan line inside screen
        var scanX = sx + ((Math.sin(t * 1.8) * 0.5 + 0.5) * sw);
        ctx.beginPath();
        ctx.moveTo(scanX, sy + 2);
        ctx.lineTo(scanX, sy + sh - 2);
        ctx.strokeStyle = 'rgba(84, 240, 204, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = '#54f0cc';
        ctx.font = '8px "Helvetica Neue", Helvetica, Arial, sans-serif';
        ctx.fillText('SEG 0.96', sx + 4, sy + sh - 5);
        ctx.restore();

      } else if (s.type === 'saliva') {
        /* 03: Microscopic radial saliva fern-like crystallization growth */
        var cx = w * 0.50, cy = h * 0.52;
        var maxR = Math.min(w, h) * 0.40;
        var cyc = (t * 0.32) % 1;
        var growth = cyc < 0.75 ? (cyc / 0.75) : 1;
        growth = 1 - Math.pow(1 - growth, 2.2);

        // Subtle microscope reticle ring
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * 1.06, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(219, 229, 237, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 7 primary fern-star crystalline axes
        var branches = 7;
        for (var b = 0; b < branches; b++) {
          var baseAng = (b / branches) * Math.PI * 2 - Math.PI * 0.5 + Math.sin(t * 0.25) * 0.04;
          var bLen = maxR * (0.82 + (b % 2) * 0.18) * growth;
          var ex2 = cx + Math.cos(baseAng) * bLen;
          var ey2 = cy + Math.sin(baseAng) * bLen;

          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex2, ey2);
          ctx.strokeStyle = '#54f0cc';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Lateral fern crystal needles
          var subCount = 6;
          for (var sub = 1; sub <= subCount; sub++) {
            var sf = sub / (subCount + 1);
            if (sf > growth) continue;
            var px = cx + Math.cos(baseAng) * (bLen * sf);
            var py = cy + Math.sin(baseAng) * (bLen * sf);
            var frondLen = maxR * 0.28 * (1 - sf * 0.62) * Math.min(1, (growth - sf) * 3.5);
            [-0.58, 0.58].forEach(function (side) {
              var fa = baseAng + side;
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px + Math.cos(fa) * frondLen, py + Math.sin(fa) * frondLen);
              ctx.strokeStyle = 'rgba(158, 250, 227, ' + (0.45 + sf * 0.4).toFixed(2) + ')';
              ctx.lineWidth = 1.1;
              ctx.stroke();
            });
          }

          // Shimmering crystal tip
          var tipGlow = 0.4 + 0.6 * (Math.sin(t * 3 + b * 1.1) * 0.5 + 0.5);
          ctx.beginPath();
          ctx.arc(ex2, ey2, 2.2 + boost * 0.8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + tipGlow.toFixed(2) + ')';
          ctx.fill();
        }

        // Subtle edge fronds mirroring microscope perimeter
        var corners = [
          { x: w * 0.12, y: h * 0.20, a: 0.55 },
          { x: w * 0.88, y: h * 0.22, a: 2.55 },
          { x: w * 0.88, y: h * 0.84, a: -2.45 },
          { x: w * 0.12, y: h * 0.84, a: -0.65 }
        ];
        corners.forEach(function (cn) {
          ctx.beginPath();
          ctx.moveTo(cn.x, cn.y);
          ctx.lineTo(cn.x + Math.cos(cn.a) * 26 * growth, cn.y + Math.sin(cn.a) * 26 * growth);
          ctx.strokeStyle = 'rgba(84, 240, 204, 0.30)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });

      } else if (s.type === 'breastcancer') {
        /* 04: Warming chamber with urine sample jar & vapor + laptop multi-channel gas sensor waveforms */
        var bx = w * 0.08, by = h * 0.34, bw = w * 0.24, bh = h * 0.48;

        // Open chamber door flap on left
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - 12, by + 6);
        ctx.lineTo(bx - 12, by + bh + 6);
        ctx.lineTo(bx, by + bh);
        ctx.strokeStyle = 'rgba(219, 229, 237, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Warming chamber body
        drawRoundRect(ctx, bx, by, bw, bh, 4);
        ctx.fillStyle = 'rgba(12, 59, 70, 0.35)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Sample jar inside chamber
        var jw = bw * 0.44, jh = bh * 0.44;
        var jx = bx + (bw - jw) * 0.5, jy = by + bh - jh - 6;
        drawRoundRect(ctx, jx, jy, jw, jh, 3);
        ctx.fillStyle = 'rgba(84, 240, 204, 0.28)';
        ctx.fill();
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        // Jar cap
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(jx - 2, jy - 4, jw + 4, 4);

        // Rising vapor particles inside chamber
        for (var vp = 0; vp < 6; vp++) {
          var prog = (t * 0.65 + vp * 0.17) % 1;
          var vx2 = bx + bw * (0.28 + (vp % 3) * 0.22) + Math.sin(t * 2 + vp) * 3;
          var vy2 = jy - 6 - prog * (bh * 0.40);
          ctx.beginPath();
          ctx.arc(vx2, vy2, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(158, 250, 227, ' + ((1 - prog) * 0.85).toFixed(2) + ')';
          ctx.fill();
        }

        // Connector cable to laptop
        ctx.beginPath();
        ctx.moveTo(bx + bw, by + bh * 0.72);
        ctx.quadraticCurveTo(w * 0.37, by + bh * 0.85, w * 0.42, h * 0.72);
        ctx.strokeStyle = 'rgba(84, 240, 204, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Laptop screen on right
        var lx = w * 0.42, ly = h * 0.20, lw = w * 0.50, lh = h * 0.58;
        drawRoundRect(ctx, lx, ly, lw, lh, 5);
        ctx.fillStyle = 'rgba(5, 6, 9, 0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Laptop base bar
        ctx.fillStyle = 'rgba(219, 229, 237, 0.55)';
        ctx.fillRect(lx - 6, ly + lh + 2, lw + 12, 4);

        // 4 live scrolling gas-sensor waveforms on left 66% of laptop screen
        var waveW = lw * 0.64;
        var colors = ['#54f0cc', '#22d3ee', '#ffffff', 'rgba(219,229,237,0.6)'];
        for (var ch = 0; ch < 4; ch++) {
          var cy2 = ly + lh * (0.20 + ch * 0.21);
          ctx.beginPath();
          for (var xx2 = 0; xx2 <= waveW; xx2 += 3) {
            var spike = Math.pow(Math.max(0, Math.sin(xx2 * 0.09 - t * (1.8 + ch * 0.3) + ch * 1.7)), 4);
            var wy = cy2 - spike * (9 + (ch === 0 ? 4 : 0)) + Math.sin(xx2 * 0.05 + t + ch) * 1.5;
            if (xx2 === 0) ctx.moveTo(lx + 8 + xx2, wy);
            else ctx.lineTo(lx + 8 + xx2, wy);
          }
          ctx.strokeStyle = colors[ch];
          ctx.lineWidth = ch === 0 ? 1.8 : 1.2;
          ctx.stroke();
        }

        // Right 28% biological analysis panel inside laptop screen
        var px2 = lx + lw * 0.72, py2 = ly + 8, pw2 = lw * 0.23, ph2 = lh - 16;
        ctx.strokeStyle = 'rgba(84, 240, 204, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px2, py2, pw2, ph2);
        for (var g = 0; g < 12; g++) {
          var gx = px2 + 5 + ((g % 3) * (pw2 - 10) * 0.5);
          var gy = py2 + 6 + (Math.floor(g / 3) * (ph2 - 12) * 0.32);
          ctx.beginPath();
          ctx.arc(gx, gy, 2 + (Math.sin(t * 2 + g) * 0.5 + 0.5), 0, Math.PI * 2);
          ctx.fillStyle = g % 3 === 0 ? '#54f0cc' : 'rgba(158, 250, 227, 0.35)';
          ctx.fill();
        }

      } else if (s.type === 'stomata') {
        /* 05: Cellular leaf epidermis mosaic + 5 breathing oval stomata pores + AI detection brackets */
        // Subtle hexagonal cellular epidermis grid
        var hexR = 26;
        ctx.strokeStyle = 'rgba(158, 250, 227, 0.13)';
        ctx.lineWidth = 1;
        for (var row = 0; row < 5; row++) {
          for (var col = 0; col < 10; col++) {
            var hx = col * hexR * 1.55 + (row % 2) * (hexR * 0.78);
            var hy = row * hexR * 1.32;
            ctx.beginPath();
            for (var sd = 0; sd < 6; sd++) {
              var ha = (sd / 6) * Math.PI * 2;
              var px3 = hx + Math.cos(ha) * hexR * 0.88;
              var py3 = hy + Math.sin(ha) * hexR * 0.88;
              if (sd === 0) ctx.moveTo(px3, py3);
              else ctx.lineTo(px3, py3);
            }
            ctx.closePath();
            ctx.stroke();
          }
        }

        // 5 angled stomata pores matching ref 05.png
        var pores = [
          { x: w * 0.22, y: h * 0.34, ang: 0.45 },
          { x: w * 0.58, y: h * 0.28, ang: 0.35 },
          { x: w * 0.44, y: h * 0.58, ang: 0.55 },
          { x: w * 0.78, y: h * 0.56, ang: 0.42 },
          { x: w * 0.24, y: h * 0.76, ang: 0.60 }
        ];
        var activeIdx = Math.floor((t * 0.9) % pores.length);

        pores.forEach(function (pr, idx) {
          var open = 0.28 + 0.72 * (Math.sin(t * 1.5 + idx * 1.3) * 0.5 + 0.5);
          var isLocked = idx === activeIdx;

          ctx.save();
          ctx.translate(pr.x, pr.y);
          ctx.rotate(pr.ang);

          // Outer oval guard cells
          ctx.beginPath();
          ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2);
          ctx.fillStyle = isLocked ? 'rgba(84, 240, 204, 0.22)' : 'rgba(158, 250, 227, 0.12)';
          ctx.fill();
          ctx.strokeStyle = isLocked ? '#54f0cc' : 'rgba(158, 250, 227, 0.65)';
          ctx.lineWidth = isLocked ? 1.8 : 1.3;
          ctx.stroke();

          // Breathing central pore slit
          ctx.beginPath();
          ctx.ellipse(0, 0, 9, 1.5 + open * 3.4, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#050609';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();

          // AI detection corner brackets
          var bs = isLocked ? 21 : 18;
          var br = 6;
          ctx.strokeStyle = isLocked ? '#54f0cc' : 'rgba(84, 240, 204, 0.32)';
          ctx.lineWidth = isLocked ? 1.8 : 1;
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
            var cx3 = pr.x + c[0] * bs, cy3 = pr.y + c[1] * bs;
            ctx.beginPath();
            ctx.moveTo(cx3 - c[0] * br, cy3);
            ctx.lineTo(cx3, cy3);
            ctx.lineTo(cx3, cy3 - c[1] * br);
            ctx.stroke();
          });
        });

        ctx.fillStyle = '#54f0cc';
        ctx.font = '9px "Helvetica Neue", Helvetica, Arial, sans-serif';
        ctx.fillText('COUNT: 05', w - 68, 22);

      } else if (s.type === 'bbva') {
        /* 06: Isometric financial document stack + bold curved upward growth ribbon arrow */
        var sx2 = w * 0.48, sy2 = h * 0.78;
        // 5 stacked isometric financial sheets
        for (var sh2 = 0; sh2 < 5; sh2++) {
          var oy = sy2 - sh2 * 5.5;
          ctx.beginPath();
          ctx.moveTo(sx2 - 68, oy);
          ctx.lineTo(sx2 - 12, oy - 18);
          ctx.lineTo(sx2 + 74, oy - 2);
          ctx.lineTo(sx2 + 18, oy + 16);
          ctx.closePath();
          ctx.fillStyle = sh2 === 4 ? 'rgba(12, 59, 70, 0.55)' : 'rgba(219, 229, 237, 0.08)';
          ctx.fill();
          ctx.strokeStyle = sh2 === 4 ? 'rgba(255, 255, 255, 0.75)' : 'rgba(219, 229, 237, 0.30)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        // Subtle ledger lines on top sheet
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1;
        for (var ln = 0; ln < 3; ln++) {
          ctx.beginPath();
          ctx.moveTo(sx2 - 36 + ln * 12, sy2 - 26 + ln * 3);
          ctx.lineTo(sx2 + 24 + ln * 12, sy2 - 16 + ln * 3);
          ctx.stroke();
        }

        // Bold curved sculptural growth arrow emerging from documents
        var p0 = { x: sx2 - 22, y: sy2 - 20 };
        var p1 = { x: sx2 + 4, y: h * 0.50 };
        var p2 = { x: sx2 + 20, y: h * 0.38 };
        var p3 = { x: w * 0.72, y: h * 0.20 };
        var drawProg = Math.min(1, ((t * 0.45) % 1.35) * 1.15);

        ctx.beginPath();
        var steps = 28;
        for (var k = 0; k <= steps; k++) {
          var u = (k / steps) * drawProg;
          var pt = cubicPt(p0, p1, p2, p3, u);
          if (k === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Parallel secondary ribbon contour
        ctx.beginPath();
        for (var k2 = 0; k2 <= steps; k2++) {
          var u2 = (k2 / steps) * drawProg;
          var pt2 = cubicPt({ x: p0.x + 12, y: p0.y + 4 }, { x: p1.x + 10, y: p1.y + 6 }, { x: p2.x + 8, y: p2.y + 5 }, p3, u2);
          if (k2 === 0) ctx.moveTo(pt2.x, pt2.y);
          else ctx.lineTo(pt2.x, pt2.y);
        }
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Arrowhead at tip
        var tip = cubicPt(p0, p1, p2, p3, drawProg);
        var prev = cubicPt(p0, p1, p2, p3, Math.max(0, drawProg - 0.05));
        var angA = Math.atan2(tip.y - prev.y, tip.x - prev.x);
        ctx.save();
        ctx.translate(tip.x, tip.y);
        ctx.rotate(angA);
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-9, -9);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-9, 9);
        ctx.closePath();
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();

        // Traveling sheen spark along arrow + rising data sparks
        var sheenU = (t * 0.8) % drawProg || 0;
        var spPt = cubicPt(p0, p1, p2, p3, sheenU);
        ctx.beginPath();
        ctx.arc(spPt.x, spPt.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fill();

        for (var dk = 0; dk < 5; dk++) {
          var dp = (t * 0.55 + dk * 0.2) % 1;
          var dx2 = w * (0.24 + dk * 0.14);
          var dy2 = h * 0.72 - dp * (h * 0.52);
          ctx.beginPath();
          ctx.arc(dx2, dy2, 1.6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(84, 240, 204, ' + ((1 - dp) * 0.75).toFixed(2) + ')';
          ctx.fill();
        }

      } else if (s.type === 'heartbeat') {
        /* 07: Baby monitor camera with blinking status LEDs + IR thermal halo + live white/aqua ECG trace */
        // Subtle 1-channel IR thermal silhouette contour on right background
        var irX = w * 0.64, irY = h * 0.50;
        for (var ring = 0; ring < 3; ring++) {
          ctx.beginPath();
          ctx.ellipse(irX, irY, 34 + ring * 20, 22 + ring * 13, -0.18, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(84, 240, 204, ' + (0.14 - ring * 0.035).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Baby monitor camera unit on left
        var camX = w * 0.21, camY = h * 0.54;
        // Stand base
        ctx.beginPath();
        ctx.ellipse(camX, camY + 42, 24, 6, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        // Rounded camera cradle & head
        drawRoundRect(ctx, camX - 24, camY - 34, 48, 68, 22);
        ctx.fillStyle = 'rgba(12, 59, 70, 0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Camera lens concentric rings
        ctx.beginPath();
        ctx.arc(camX + 2, camY - 6, 13, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(5, 6, 9, 0.85)';
        ctx.fill();
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(camX + 2, camY - 6, 5.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Vertical blinking side status LEDs synced to ECG pulse
        var beatPulse = Math.pow(Math.max(0, Math.sin(t * 2.6)), 6);
        for (var led = 0; led < 3; led++) {
          ctx.beginPath();
          ctx.arc(camX - 16, camY - 12 + led * 10, 2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(84, 240, 204, ' + (0.35 + beatPulse * 0.65).toFixed(2) + ')';
          ctx.fill();
        }

        // Crisp continuous P-QRS-T ECG heartbeat waveform streaming from lens
        var ecgStart = camX + 16, ecgEnd = w * 0.94, ecgY = camY - 4;
        var ecgW = ecgEnd - ecgStart;
        ctx.beginPath();
        for (var ex3 = 0; ex3 <= ecgW; ex3 += 2) {
          var p = ((ex3 / 78) - t * 0.65) % 1;
          if (p < 0) p += 1;
          var ampE = 0;
          if (p > 0.18 && p < 0.28) ampE = -Math.sin(((p - 0.18) / 0.10) * Math.PI) * 7;
          else if (p >= 0.36 && p < 0.41) ampE = Math.sin(((p - 0.36) / 0.05) * Math.PI) * 9;
          else if (p >= 0.41 && p < 0.48) ampE = -Math.sin(((p - 0.41) / 0.07) * Math.PI) * 34;
          else if (p >= 0.48 && p < 0.54) ampE = Math.sin(((p - 0.48) / 0.06) * Math.PI) * 18;
          else if (p >= 0.64 && p < 0.78) ampE = -Math.sin(((p - 0.64) / 0.14) * Math.PI) * 10;
          if (ex3 === 0) ctx.moveTo(ecgStart + ex3, ecgY + ampE);
          else ctx.lineTo(ecgStart + ex3, ecgY + ampE);
        }
        ctx.strokeStyle = 'rgba(84, 240, 204, 0.35)';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#54f0cc';
        ctx.font = '9px "Helvetica Neue", Helvetica, Arial, sans-serif';
        ctx.fillText('1CH IR · 128 BPM', w - 94, 22);

      } else if (s.type === 'chatagents') {
        /* 08: Bobbing chatbot head + local shop storefront with AI gear + speech bubble with typing dots */
        // Left: friendly bobbing chatbot head with antennas
        var bob = Math.sin(t * 2.1) * 4.5;
        var bx2 = w * 0.20, by2 = h * 0.56 + bob;
        // Antennas
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bx2 - 10, by2 - 14);
        ctx.lineTo(bx2 - 15, by2 - 24);
        ctx.moveTo(bx2 + 10, by2 - 14);
        ctx.lineTo(bx2 + 15, by2 - 24);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx2 - 15, by2 - 25, 2.2, 0, Math.PI * 2);
        ctx.arc(bx2 + 15, by2 - 25, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Chatbot head shell
        drawRoundRect(ctx, bx2 - 19, by2 - 15, 38, 30, 11);
        ctx.fillStyle = 'rgba(12, 59, 70, 0.65)';
        ctx.fill();
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 1.7;
        ctx.stroke();
        // Eyes + smile
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx2 - 6, by2 - 2, 2.2, 0, Math.PI * 2);
        ctx.arc(bx2 + 6, by2 - 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx2, by2 + 3, 5, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.strokeStyle = '#9efae3';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Bottom-center: local storefront shop with pitched roof + AI gear sign
        var shX = w * 0.55, shY = h * 0.84;
        // House body
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(shX - 28, shY - 28, 42, 28);
        // Pitched roof
        ctx.beginPath();
        ctx.moveTo(shX - 33, shY - 28);
        ctx.lineTo(shX - 7, shY - 46);
        ctx.lineTo(shX + 19, shY - 28);
        ctx.closePath();
        ctx.fillStyle = 'rgba(84, 240, 204, 0.20)';
        ctx.fill();
        ctx.strokeStyle = '#54f0cc';
        ctx.stroke();
        // Doorway
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.strokeRect(shX - 13, shY - 16, 12, 16);

        // Side signboard with rotating AI gear
        var gX = shX + 30, gY = shY - 22;
        drawRoundRect(ctx, gX - 14, gY - 12, 28, 22, 3);
        ctx.fillStyle = 'rgba(5, 6, 9, 0.75)';
        ctx.fill();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.save();
        ctx.translate(gX, gY - 1);
        ctx.rotate(t * 0.9);
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.stroke();
        for (var gt = 0; gt < 6; gt++) {
          var ga = (gt / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ga) * 4.5, Math.sin(ga) * 4.5);
          ctx.lineTo(Math.cos(ga) * 7.2, Math.sin(ga) * 7.2);
          ctx.stroke();
        }
        ctx.restore();

        // Upper-center: prominent circular speech bubble with dialogue icons & typing dots
        var sbX = w * 0.58, sbY = h * 0.34, sbR = 30;
        ctx.beginPath();
        ctx.arc(sbX, sbY, sbR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(5, 6, 9, 0.65)';
        ctx.fill();
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Speech tail
        ctx.beginPath();
        ctx.moveTo(sbX - 22, sbY + 18);
        ctx.lineTo(sbX - 34, sbY + 30);
        ctx.lineTo(sbX - 11, sbY + 27);
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Interlocked mini chat bubble + animated typing dots
        drawRoundRect(ctx, sbX - 16, sbY - 11, 20, 14, 4);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        drawRoundRect(ctx, sbX - 3, sbY - 4, 20, 14, 4);
        ctx.strokeStyle = '#22d3ee';
        ctx.stroke();

        for (var td = 0; td < 3; td++) {
          var dotY = sbY + 3 + Math.sin(t * 4 - td * 0.9) * 2.2;
          ctx.beginPath();
          ctx.arc(sbX + 2 + td * 5, dotY, 1.5, 0, Math.PI * 2);
          ctx.fillStyle = '#54f0cc';
          ctx.fill();
        }

        // Floating order-confirmation sparks rising from shop
        for (var ob = 0; ob < 3; ob++) {
          var op = (t * 0.45 + ob * 0.33) % 1;
          var ox = w * 0.80 + Math.sin(t + ob) * 5;
          var oy2 = h * 0.76 - op * (h * 0.54);
          ctx.beginPath();
          ctx.arc(ox, oy2, 5, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(84, 240, 204, ' + ((1 - op) * 0.8).toFixed(2) + ')';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(ox - 2.2, oy2);
          ctx.lineTo(ox - 0.5, oy2 + 2);
          ctx.lineTo(ox + 2.6, oy2 - 2);
          ctx.stroke();
        }

      } else if (s.type === 'deepfake') {
        /* 09: Split-screen forensic dashboard (Video / Image / Audio paired + central verification bus) */
        var padX = 18, midGap = 24;
        var colW = (w - padX * 2 - midGap) * 0.5;
        var leftX = padX, rightX = padX + colW + midGap;
        var rowsY = [16, 62, 114];
        var rowsH = [38, 44, 40];

        // Central vertical verification bus
        var busX = w * 0.5;
        ctx.strokeStyle = 'rgba(84, 240, 204, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(busX - 3, rowsY[0] + 19);
        ctx.lineTo(busX - 3, rowsY[2] + 20);
        ctx.moveTo(busX + 3, rowsY[0] + 19);
        ctx.lineTo(busX + 3, rowsY[2] + 20);
        ctx.stroke();

        // Moving verification pulse on central bus
        var pulseY = rowsY[0] + 19 + ((Math.sin(t * 2.0) * 0.5 + 0.5) * (rowsY[2] - rowsY[0]));
        ctx.beginPath();
        ctx.arc(busX, pulseY, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = '#54f0cc';
        ctx.fill();

        rowsY.forEach(function (ry, rIdx) {
          var rh = rowsH[rIdx];
          // Horizontal bus taps
          ctx.strokeStyle = 'rgba(84, 240, 204, 0.35)';
          ctx.beginPath();
          ctx.moveTo(leftX + colW, ry + rh * 0.5);
          ctx.lineTo(rightX, ry + rh * 0.5);
          ctx.stroke();

          [leftX, rightX].forEach(function (cx4, side) {
            drawRoundRect(ctx, cx4, ry, colW, rh, 4);
            ctx.fillStyle = 'rgba(5, 6, 9, 0.65)';
            ctx.fill();
            ctx.strokeStyle = side === 1 ? '#54f0cc' : 'rgba(219, 229, 237, 0.32)';
            ctx.lineWidth = side === 1 ? 1.5 : 1;
            ctx.stroke();

            if (rIdx === 0) {
              // Paired video frames with play triangle + scrubber bar
              var px4 = cx4 + colW * 0.5, py4 = ry + rh * 0.44;
              ctx.beginPath();
              ctx.moveTo(px4 - 4, py4 - 5);
              ctx.lineTo(px4 + 6, py4);
              ctx.lineTo(px4 - 4, py4 + 5);
              ctx.closePath();
              ctx.fillStyle = side === 1 ? '#54f0cc' : '#ffffff';
              ctx.fill();
              var scProg = (t * 0.35 + side * 0.08) % 1;
              ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
              ctx.fillRect(cx4 + 8, ry + rh - 8, colW - 16, 2);
              ctx.fillStyle = '#54f0cc';
              ctx.fillRect(cx4 + 8, ry + rh - 8, (colW - 16) * scProg, 2);
            } else if (rIdx === 1) {
              // Paired architectural spires (landmark photo comparison) + sweeping scan bar
              var baseSpY = ry + rh - 6;
              var spXs = [0.30, 0.43, 0.57, 0.70];
              var spHs = [18, 28, 26, 16];
              ctx.strokeStyle = side === 1 ? 'rgba(158, 250, 227, 0.8)' : 'rgba(219, 229, 237, 0.55)';
              ctx.lineWidth = 1.2;
              spXs.forEach(function (f, i2) {
                var tx = cx4 + colW * f;
                ctx.beginPath();
                ctx.moveTo(tx - 5, baseSpY);
                ctx.lineTo(tx, baseSpY - spHs[i2]);
                ctx.lineTo(tx + 5, baseSpY);
                ctx.stroke();
              });
              if (side === 1) {
                var scanX2 = cx4 + 4 + ((Math.sin(t * 2.2) * 0.5 + 0.5) * (colW - 8));
                ctx.beginPath();
                ctx.moveTo(scanX2, ry + 3);
                ctx.lineTo(scanX2, ry + rh - 3);
                ctx.strokeStyle = '#54f0cc';
                ctx.lineWidth = 1.4;
                ctx.stroke();
              }
            } else {
              // Paired mirrored oscillating audio waveforms
              var bars2 = 16;
              var bw3 = (colW - 14) / bars2;
              var midY2 = ry + rh * 0.5;
              for (var b2 = 0; b2 < bars2; b2++) {
                var a2 = Math.abs(Math.sin(b2 * 0.6 + t * 2.6 + side * 0.5) * Math.cos(b2 * 0.25 - t * 1.1));
                var bh2 = 3 + a2 * (rh * 0.38);
                ctx.fillStyle = side === 1 ? '#54f0cc' : '#22d3ee';
                ctx.fillRect(cx4 + 7 + b2 * bw3, midY2 - bh2, Math.max(1.5, bw3 - 2), bh2 * 2);
              }
            }
          });
        });

      } else if (s.type === 'voip') {
        /* 10: Dense interwoven fiber network + dim flickering routes vs bright optimal multi-node path */
        // Background interwoven dark fiber web
        ctx.strokeStyle = 'rgba(219, 229, 237, 0.14)';
        ctx.lineWidth = 1.1;
        for (var f = 0; f < 10; f++) {
          ctx.beginPath();
          ctx.moveTo(0, h * (0.1 + f * 0.09));
          ctx.bezierCurveTo(
            w * 0.35, h * (0.85 - f * 0.07),
            w * 0.65, h * (0.15 + f * 0.08),
            w, h * (0.90 - f * 0.08)
          );
          ctx.stroke();
        }

        // Competing suboptimal paths (flickering / stalling packets)
        var altPaths = [
          [{ x: 0, y: h * 0.22 }, { x: w * 0.35, y: h * 0.42 }, { x: w * 0.62, y: h * 0.62 }, { x: w, y: h * 0.82 }],
          [{ x: w * 0.24, y: h }, { x: w * 0.46, y: h * 0.65 }, { x: w * 0.72, y: h * 0.48 }, { x: w, y: h * 0.28 }]
        ];
        altPaths.forEach(function (ap, idx) {
          var flick = 0.22 + 0.25 * (Math.sin(t * 4.5 + idx * 2.1) * 0.5 + 0.5);
          ctx.beginPath();
          ctx.moveTo(ap[0].x, ap[0].y);
          ctx.bezierCurveTo(ap[1].x, ap[1].y, ap[2].x, ap[2].y, ap[3].x, ap[3].y);
          ctx.strokeStyle = 'rgba(34, 211, 238, ' + flick.toFixed(2) + ')';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Stalling packet on suboptimal branch
          var su = ((t * 0.28 + idx * 0.4) % 1);
          var stallU = su > 0.55 && su < 0.75 ? 0.55 : su;
          var spt = cubicPt(ap[0], ap[1], ap[2], ap[3], stallU);
          ctx.beginPath();
          ctx.arc(spt.x, spt.y, 2.6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(34, 211, 238, 0.65)';
          ctx.fill();
        });

        // Dominant bright optimal route from bottom-left to top-right
        var op0 = { x: w * 0.06, y: h * 0.90 };
        var op1 = { x: w * 0.34, y: h * 0.62 };
        var op2 = { x: w * 0.56, y: h * 0.44 };
        var op3 = { x: w * 0.92, y: h * 0.12 };

        ctx.beginPath();
        ctx.moveTo(op0.x, op0.y);
        ctx.bezierCurveTo(op1.x, op1.y, op2.x, op2.y, op3.x, op3.y);
        ctx.strokeStyle = 'rgba(84, 240, 204, 0.28)';
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Relay nodes along optimal path
        for (var rn = 0; rn <= 5; rn++) {
          var rp = cubicPt(op0, op1, op2, op3, rn / 5);
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, 5, 0, Math.PI * 2);
          ctx.fillStyle = '#0c3b46';
          ctx.fill();
          ctx.strokeStyle = '#54f0cc';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // Fast luminous packets zipping smoothly along optimal path
        for (var pk = 0; pk < 3; pk++) {
          var pu = (t * 0.55 + pk * 0.33) % 1;
          var pp = cubicPt(op0, op1, op2, op3, pu);
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, 6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(84, 240, 204, 0.32)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }

      } else if (s.type === 'lookalike') {
        /* 11: Smartphone split-screen selfie vs scientist portrait + facial landmark mesh + match % */
        var phX = w * 0.18, phY = h * 0.11, phW = Math.min(w * 0.34, 108), phH = h * 0.78;
        drawRoundRect(ctx, phX, phY, phW, phH, 10);
        ctx.fillStyle = 'rgba(5, 6, 9, 0.78)';
        ctx.fill();
        ctx.strokeStyle = '#54f0cc';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        var scrX = phX + 6, scrY = phY + 9, scrW = phW - 12, scrH = phH - 18;
        var halfH = scrH * 0.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1;
        ctx.strokeRect(scrX, scrY, scrW, scrH);
        ctx.beginPath();
        ctx.moveTo(scrX, scrY + halfH);
        ctx.lineTo(scrX + scrW, scrY + halfH);
        ctx.stroke();

        var fcx = scrX + scrW * 0.5;
        var topCy = scrY + halfH * 0.52;
        var botCy = scrY + halfH * 1.52;

        // Top selfie portrait wireframe + facial landmarks
        ctx.beginPath();
        ctx.ellipse(fcx, topCy, 14, 17, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        // Playful tongue / smile arc
        ctx.beginPath();
        ctx.arc(fcx, topCy + 7, 4, 0, Math.PI);
        ctx.strokeStyle = '#54f0cc';
        ctx.stroke();

        // Bottom Einstein portrait wireframe (iconic fluffy wild hair + mustache)
        ctx.beginPath();
        ctx.ellipse(fcx, botCy, 13, 16, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(219, 229, 237, 0.75)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        // Wild hair tufts
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.2;
        for (var hr = 0; hr < 7; hr++) {
          var ha2 = Math.PI * 0.85 + (hr / 6) * Math.PI * 1.3;
          ctx.beginPath();
          ctx.arc(fcx + Math.cos(ha2) * 16, botCy + Math.sin(ha2) * 14, 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Mustache
        ctx.beginPath();
        ctx.moveTo(fcx - 6, botCy + 5);
        ctx.quadraticCurveTo(fcx, botCy + 3, fcx + 6, botCy + 5);
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        // Pulsing facial landmark mesh points on both portraits
        var lmPulse = 0.45 + 0.55 * (Math.sin(t * 2.8) * 0.5 + 0.5);
        [topCy, botCy].forEach(function (cy3) {
          var lms = [
            { x: fcx - 5, y: cy3 - 4 },
            { x: fcx + 5, y: cy3 - 4 },
            { x: fcx, y: cy3 + 1 },
            { x: fcx - 5, y: cy3 + 7 },
            { x: fcx + 5, y: cy3 + 7 }
          ];
          ctx.strokeStyle = 'rgba(84, 240, 204, ' + (0.35 + lmPulse * 0.45).toFixed(2) + ')';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(lms[0].x, lms[0].y);
          ctx.lineTo(lms[1].x, lms[1].y);
          ctx.lineTo(lms[2].x, lms[2].y);
          ctx.closePath();
          ctx.moveTo(lms[2].x, lms[2].y);
          ctx.lineTo(lms[3].x, lms[3].y);
          ctx.lineTo(lms[4].x, lms[4].y);
          ctx.closePath();
          ctx.stroke();
          lms.forEach(function (lm) {
            ctx.beginPath();
            ctx.arc(lm.x, lm.y, 1.8, 0, Math.PI * 2);
            ctx.fillStyle = '#54f0cc';
            ctx.fill();
          });
        });

        // Subtle periodic camera shutter flash
        var flash = Math.pow(Math.max(0, Math.sin(t * 1.4)), 14);
        if (flash > 0.02) {
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (flash * 0.35).toFixed(2) + ')';
          ctx.fillRect(scrX, scrY, scrW, scrH);
        }

        // Right side: embedding comparison bars & match lock-in indicator
        var rx = phX + phW + 18, rw = Math.max(40, w - rx - 16);
        var matchVal = 88 + Math.round((Math.sin(t * 1.1) * 0.5 + 0.5) * 9);
        ctx.fillStyle = '#54f0cc';
        ctx.font = 'bold 11px "Helvetica Neue", Helvetica, Arial, sans-serif';
        ctx.fillText('MATCH ' + matchVal + '%', rx, h * 0.34);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.font = '9px "Helvetica Neue", Helvetica, Arial, sans-serif';
        ctx.fillText('A. EINSTEIN', rx, h * 0.46);

        // Embedding similarity bars
        for (var mb = 0; mb < 4; mb++) {
          var by3 = h * 0.55 + mb * 11;
          var pct = 0.52 + 0.42 * (Math.sin(t * 1.3 + mb * 1.1) * 0.5 + 0.5);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.fillRect(rx, by3, rw, 5);
          ctx.fillStyle = mb === 0 ? '#54f0cc' : '#22d3ee';
          ctx.fillRect(rx, by3, rw * pct, 5);
        }
      }
    }

    if (prefersReducedMotion) {
      vizStates.forEach(function (st) {
        renderVizFrame(st, 3.2);
      });
      return;
    }

    var lastVizTime = performance.now();
    function animateViz(now) {
      var dt = Math.min(0.05, Math.max(0, (now - lastVizTime) / 1000));
      lastVizTime = now;
      for (var i = 0; i < vizStates.length; i++) {
        var s = vizStates[i];
        if (!s.visible) continue;
        s.hoverBoost += ((s.hovered ? 1 : 0) - s.hoverBoost) * 0.12;
        s.phase += dt * (1.8 + s.hoverBoost * 1.2);
        renderVizFrame(s, s.phase);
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
