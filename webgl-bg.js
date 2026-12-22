/* ==========================================================================
   Cerebrium-Inspired Pure WebGL 3D Glossy Sculpted Ribbons & Particle Field
   Zero external dependencies (works natively via file:// index.html).
   Includes automatic high-DPI 2D Canvas fallback if WebGL is unavailable.
   ========================================================================== */
(function () {
  'use strict';

  var canvas = document.getElementById('webgl-bg');
  if (!canvas) return;

  var state = {
    mouseX: 0,
    mouseY: 0,
    targetMouseX: 0,
    targetMouseY: 0,
    scroll: 0,
    targetScroll: 0,
    hold: 0,
    targetHold: 0,
    time: 0,
    width: window.innerWidth,
    height: window.innerHeight
  };

  window.CerebriumBG = {
    setHold: function (val) {
      state.targetHold = Math.max(0, Math.min(1, val));
    },
    getHold: function () {
      return state.hold;
    }
  };

  window.addEventListener('pointermove', function (e) {
    state.targetMouseX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    state.targetMouseY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
  }, { passive: true });

  function updateScrollTarget() {
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    state.targetScroll = window.scrollY / maxScroll;
  }
  window.addEventListener('scroll', updateScrollTarget, { passive: true });
  updateScrollTarget();

  var gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance'
  }) || canvas.getContext('experimental-webgl');

  if (!gl) {
    initFallback2D(canvas, state);
    return;
  }

  /* ------------------------------------------------------------------------
     1. Shader Helpers
     ------------------------------------------------------------------------ */
  function compileShader(type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('WebGL shader error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(vsSrc, fsSrc) {
    var vs = compileShader(gl.VERTEX_SHADER, vsSrc);
    var fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('WebGL link error:', gl.getProgramInfoLog(prog));
      return null;
    }
    return prog;
  }

  /* ------------------------------------------------------------------------
     2. Volumetric Backdrop Glow Shader
     ------------------------------------------------------------------------ */
  var bgVS = [
    'attribute vec2 aPos;',
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = aPos * 0.5 + 0.5;',
    '  gl_Position = vec4(aPos, 0.999, 1.0);',
    '}'
  ].join('\n');

  var bgFS = [
    'precision highp float;',
    'varying vec2 vUv;',
    'uniform float uTime;',
    'uniform float uScroll;',
    'uniform float uHold;',
    'uniform vec2 uMouse;',
    'uniform vec2 uRes;',
    'void main() {',
    '  vec2 p = vUv;',
    '  float aspect = uRes.x / max(1.0, uRes.y);',
    '  vec2 uv = (p - 0.5) * vec2(aspect, 1.0);',
    '  vec3 base = vec3(0.043, 0.051, 0.075);', // #0b0d13 deep matte obsidian
    '  vec2 c1 = vec2(0.45 * sin(uTime * 0.14 + uScroll * 2.2) + uMouse.x * 0.12, 0.22 * cos(uTime * 0.16) + uMouse.y * 0.08);',
    '  vec2 c2 = vec2(-0.55 * cos(uTime * 0.12 + uScroll * 2.6), -0.22 * sin(uTime * 0.15) + 0.10);',
    '  vec2 c3 = vec2(0.14 * sin(uTime * 0.22), -0.32 + 0.22 * cos(uScroll * 3.2));',
    '  float g1 = exp(-dot(uv - c1, uv - c1) * (2.6 - uHold * 0.7));',
    '  float g2 = exp(-dot(uv - c2, uv - c2) * 2.2);',
    '  float g3 = exp(-dot(uv - c3, uv - c3) * (3.6 - uHold * 1.1));',
    '  vec3 slate = vec3(0.060, 0.135, 0.215);',
    '  vec3 teal = vec3(0.055, 0.205, 0.215);',
    '  vec3 aqua = vec3(0.220, 0.780, 0.660);',
    '  vec3 col = base + slate * g2 * 0.48 + teal * g1 * (0.34 + uHold * 0.28) + aqua * g3 * (0.09 + uHold * 0.34);',
    '  float vig = smoothstep(1.5, 0.25, length(uv));',
    '  col *= mix(0.62, 1.04, vig);',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  /* ------------------------------------------------------------------------
     3. 3D Sculpted Glossy Ribbon Shader (Analytical Surface Normals + GGX/Fresnel)
     ------------------------------------------------------------------------ */
  var ribbonVS = [
    'precision highp float;',
    'attribute vec2 aGrid;', // x: u in [0,1] along length, y: v in [-1,1] across width
    'uniform float uTime;',
    'uniform float uScroll;',
    'uniform float uHold;',
    'uniform vec2 uMouse;',
    'uniform float uAspect;',
    'uniform vec4 uParams;', // x: phase, y: zOffset, z: width, w: speed
    'uniform vec3 uTilt;',   // x: yOffset, y: twistFreq, z: amp
    'varying vec3 vNormal;',
    'varying vec3 vViewDir;',
    'varying vec2 vUv;',
    'varying float vDepth;',
    'varying float vEnergy;',

    'vec3 evalRibbon(float u, float v) {',
    '  float t = uTime * uParams.w + uParams.x;',
    '  float holdBoost = 1.0 + uHold * 1.65;',
    '  float s = (u - 0.5) * 6.4;',
    '  float wave1 = sin(s * 0.92 + t * 0.75 + uScroll * 3.8) * uTilt.z;',
    '  float wave2 = cos(s * 1.48 - t * 0.52 + uParams.x * 1.7) * (0.48 + uHold * 0.28);',
    '  float cx = s * (1.18 + uHold * 0.12) + sin(s * 0.6 + t * 0.4) * 0.35;',
    '  float cy = uTilt.x + wave1 + wave2 * 0.68 + uMouse.y * 0.32 * (1.0 - abs(u - 0.5));',
    '  float cz = uParams.y + cos(s * 0.85 + t * 0.65 + uScroll * 2.6) * (0.85 + uHold * 0.55) + uHold * 0.75;',
    '  float twist = s * uTilt.y + t * 0.62 + uScroll * 4.5 + uHold * 2.4 * u;',
    '  float taper = sin(u * 3.14159265);',
    '  float w = uParams.z * (0.45 + 0.65 * pow(taper, 0.55)) * (1.0 + uHold * 0.22);',
    '  float arch = (1.0 - v * v) * 0.14;',
    '  vec3 offset = vec3(',
    '    sin(twist * 0.5) * v * w * 0.25,',
    '    cos(twist) * v * w + sin(twist) * arch,',
    '    sin(twist) * v * w - cos(twist) * arch',
    '  );',
    '  vec3 pos = vec3(cx, cy, cz) + offset;',
    '  // Gentle global 3D rotation driven by scroll & mouse',
    '  float ry = uMouse.x * 0.26 + sin(uScroll * 3.14159) * 0.32;',
    '  float rx = -uMouse.y * 0.18 + uScroll * 0.42 - 0.15;',
    '  float cyR = cos(ry), syR = sin(ry);',
    '  float cxR = cos(rx), sxR = sin(rx);',
    '  pos = vec3(pos.x * cyR + pos.z * syR, pos.y, -pos.x * syR + pos.z * cyR);',
    '  pos = vec3(pos.x, pos.y * cxR - pos.z * sxR, pos.y * sxR + pos.z * cxR);',
    '  return pos;',
    '}',

    'void main() {',
    '  float u = aGrid.x;',
    '  float v = aGrid.y;',
    '  float eps = 0.008;',
    '  vec3 p = evalRibbon(u, v);',
    '  vec3 pu = evalRibbon(u + eps, v) - p;',
    '  vec3 pv = evalRibbon(u, v + eps) - p;',
    '  vec3 n = normalize(cross(pu, pv));',
    '  vNormal = n;',
    '  vec3 camPos = vec3(0.0, 0.0, 5.2 - uHold * 0.85);',
    '  vViewDir = normalize(camPos - p);',
    '  vUv = vec2(u, v * 0.5 + 0.5);',
    '  vDepth = p.z;',
    '  vEnergy = sin(u * 14.0 - uTime * (2.0 + uHold * 5.0) + uParams.x) * 0.5 + 0.5;',

    '  // Perspective projection',
    '  float fov = 1.65 - uHold * 0.25;',
    '  vec3 rel = p - camPos;',
    '  float z = max(0.2, -rel.z);',
    '  vec2 proj = vec2((rel.x * fov) / (z * uAspect), (rel.y * fov) / z);',
    '  float ndcZ = (z - 0.5) / 14.0;',
    '  gl_Position = vec4(proj, ndcZ * 2.0 - 1.0, 1.0);',
    '}'
  ].join('\n');

  var ribbonFS = [
    'precision highp float;',
    'varying vec3 vNormal;',
    'varying vec3 vViewDir;',
    'varying vec2 vUv;',
    'varying float vDepth;',
    'varying float vEnergy;',
    'uniform vec3 uColorA;',
    'uniform vec3 uColorB;',
    'uniform vec3 uRimColor;',
    'uniform float uHold;',
    'uniform float uTime;',

    'void main() {',
    '  vec3 N = normalize(vNormal);',
    '  if (!gl_FrontFacing) N = -N;',
    '  vec3 V = normalize(vViewDir);',
    '  vec3 L1 = normalize(vec3(0.65, 0.85, 0.95));',
    '  vec3 L2 = normalize(vec3(-0.85, -0.35, 0.65));',
    '  vec3 L3 = normalize(vec3(0.15, -0.9, 0.55));',

    '  float diff1 = max(dot(N, L1), 0.0);',
    '  float diff2 = max(dot(N, L2), 0.0);',
    '  vec3 H1 = normalize(L1 + V);',
    '  vec3 H2 = normalize(L2 + V);',
    '  float spec1 = pow(max(dot(N, H1), 0.0), 48.0);',
    '  float spec2 = pow(max(dot(N, H2), 0.0), 22.0);',
    '  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);',

    '  // Matte-gloss architectural studio lighting',
    '  float grad = smoothstep(0.0, 1.0, vUv.x * 0.7 + vUv.y * 0.3);',
    '  vec3 baseCol = mix(uColorA, uColorB, grad);',
    '  vec3 col = baseCol * (0.24 + diff1 * 0.72 + diff2 * 0.30);',

    '  // Crisp silver-warm studio specular & restrained signal-aquamarine rim',
    '  col += vec3(0.92, 0.90, 0.88) * spec1 * 0.82;',
    '  col += uRimColor * spec2 * 0.38;',
    '  col += mix(uRimColor, vec3(0.329, 0.941, 0.800), 0.38 + 0.62 * uHold) * fresnel * (0.72 + uHold * 0.82);',

    '  // Fine architectural edge filament',
    '  float edgeLine = smoothstep(0.42, 0.5, abs(vUv.y - 0.5));',
    '  col += vec3(0.329, 0.941, 0.800) * edgeLine * (0.24 + vEnergy * (0.22 + uHold * 0.75));',

    '  // Soft depth atmospheric fade',
    '  float edgeAlpha = smoothstep(0.0, 0.09, vUv.x) * smoothstep(1.0, 0.91, vUv.x);',
    '  float alpha = edgeAlpha * (0.86 + fresnel * 0.14);',
    '  gl_FragColor = vec4(col, alpha);',
    '}'
  ].join('\n');

  /* ------------------------------------------------------------------------
     4. Floating 3D Spark Particles Shader
     ------------------------------------------------------------------------ */
  var ptVS = [
    'precision highp float;',
    'attribute vec3 aSeed;',
    'uniform float uTime;',
    'uniform float uHold;',
    'uniform float uScroll;',
    'uniform vec2 uMouse;',
    'uniform float uAspect;',
    'varying float vAlpha;',
    'varying float vMix;',
    'void main() {',
    '  float speed = 0.08 + aSeed.z * 0.12 + uHold * 0.95;',
    '  float z = mod(aSeed.z * 8.0 + uTime * speed + uScroll * 2.5, 8.0) - 4.0;',
    '  float x = (aSeed.x - 0.5) * 9.5 + sin(uTime * 0.3 + aSeed.y * 10.0) * 0.35 + uMouse.x * 0.4;',
    '  float y = (aSeed.y - 0.5) * 5.8 + cos(uTime * 0.25 + aSeed.x * 10.0) * 0.25 + uMouse.y * 0.25;',
    '  float dist = max(0.4, 4.8 - z);',
    '  vec2 proj = vec2((x * 1.4) / (dist * uAspect), (y * 1.4) / dist);',
    '  gl_Position = vec4(proj, 0.0, 1.0);',
    '  gl_PointSize = clamp((10.5 / dist) * (1.0 + uHold * 0.9), 1.5, 9.0);',
    '  vAlpha = smoothstep(4.0, 1.5, abs(z)) * (0.35 + uHold * 0.45);',
    '  vMix = aSeed.x;',
    '}'
  ].join('\n');

  var ptFS = [
    'precision highp float;',
    'varying float vAlpha;',
    'varying float vMix;',
    'void main() {',
    '  float d = length(gl_PointCoord - 0.5);',
    '  if (d > 0.5) discard;',
    '  float glow = pow(1.0 - d * 2.0, 2.2);',
    '  vec3 c = mix(vec3(0.65, 0.86, 0.96), vec3(0.329, 0.941, 0.800), smoothstep(0.3, 0.85, vMix));',
    '  gl_FragColor = vec4(c, glow * vAlpha);',
    '}'
  ].join('\n');

  var bgProg = createProgram(bgVS, bgFS);
  var ribbonProg = createProgram(ribbonVS, ribbonFS);
  var ptProg = createProgram(ptVS, ptFS);
  if (!bgProg || !ribbonProg || !ptProg) {
    initFallback2D(canvas, state);
    return;
  }

  /* ------------------------------------------------------------------------
     5. Geometry Buffers
     ------------------------------------------------------------------------ */
  // Fullscreen quad
  var quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  // Ribbon grid mesh (110 x 18)
  var segU = 110;
  var segV = 18;
  var verts = [];
  var indices = [];
  for (var iu = 0; iu <= segU; iu++) {
    var u = iu / segU;
    for (var iv = 0; iv <= segV; iv++) {
      var v = (iv / segV) * 2 - 1;
      verts.push(u, v);
    }
  }
  for (var iu2 = 0; iu2 < segU; iu2++) {
    for (var iv2 = 0; iv2 < segV; iv2++) {
      var a = iu2 * (segV + 1) + iv2;
      var b = a + 1;
      var c = a + (segV + 1);
      var d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  var ribbonVBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ribbonVBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);

  var ribbonIBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribbonIBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

  // Particles
  var ptCount = 130;
  var ptData = new Float32Array(ptCount * 3);
  for (var i = 0; i < ptCount; i++) {
    ptData[i * 3] = Math.random();
    ptData[i * 3 + 1] = Math.random();
    ptData[i * 3 + 2] = Math.random();
  }
  var ptBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf);
  gl.bufferData(gl.ARRAY_BUFFER, ptData, gl.STATIC_DRAW);

  // 5 Sculpted obsidian & smoked-glass studio ribbons
  var ribbons = [
    {
      params: [0.2, -1.6, 0.74, 0.28],
      tilt: [0.62, 1.10, 0.74],
      colA: [0.05, 0.09, 0.14],
      colB: [0.10, 0.20, 0.26],
      rim: [0.72, 0.82, 0.82]
    },
    {
      params: [1.9, -0.8, 0.62, 0.34],
      tilt: [-0.25, 1.38, 0.86],
      colA: [0.06, 0.11, 0.16],
      colB: [0.09, 0.30, 0.31],
      rim: [0.33, 0.94, 0.80]
    },
    {
      params: [3.6, -0.2, 0.50, 0.32],
      tilt: [0.15, 1.58, 0.60],
      colA: [0.07, 0.13, 0.17],
      colB: [0.12, 0.38, 0.36],
      rim: [0.46, 0.92, 0.82]
    },
    {
      params: [5.1, -2.1, 0.86, 0.22],
      tilt: [-0.72, 0.92, 0.80],
      colA: [0.04, 0.06, 0.10],
      colB: [0.08, 0.16, 0.22],
      rim: [0.55, 0.68, 0.72]
    },
    {
      params: [2.7, 0.35, 0.36, 0.42],
      tilt: [0.82, 1.75, 0.54],
      colA: [0.07, 0.18, 0.20],
      colB: [0.16, 0.52, 0.46],
      rim: [0.72, 0.98, 0.91]
    }
  ];

  // Uniform & attribute locations
  var bgLoc = {
    aPos: gl.getAttribLocation(bgProg, 'aPos'),
    uTime: gl.getUniformLocation(bgProg, 'uTime'),
    uScroll: gl.getUniformLocation(bgProg, 'uScroll'),
    uHold: gl.getUniformLocation(bgProg, 'uHold'),
    uMouse: gl.getUniformLocation(bgProg, 'uMouse'),
    uRes: gl.getUniformLocation(bgProg, 'uRes')
  };

  var rbLoc = {
    aGrid: gl.getAttribLocation(ribbonProg, 'aGrid'),
    uTime: gl.getUniformLocation(ribbonProg, 'uTime'),
    uScroll: gl.getUniformLocation(ribbonProg, 'uScroll'),
    uHold: gl.getUniformLocation(ribbonProg, 'uHold'),
    uMouse: gl.getUniformLocation(ribbonProg, 'uMouse'),
    uAspect: gl.getUniformLocation(ribbonProg, 'uAspect'),
    uParams: gl.getUniformLocation(ribbonProg, 'uParams'),
    uTilt: gl.getUniformLocation(ribbonProg, 'uTilt'),
    uColorA: gl.getUniformLocation(ribbonProg, 'uColorA'),
    uColorB: gl.getUniformLocation(ribbonProg, 'uColorB'),
    uRimColor: gl.getUniformLocation(ribbonProg, 'uRimColor')
  };

  var ptLoc = {
    aSeed: gl.getAttribLocation(ptProg, 'aSeed'),
    uTime: gl.getUniformLocation(ptProg, 'uTime'),
    uHold: gl.getUniformLocation(ptProg, 'uHold'),
    uScroll: gl.getUniformLocation(ptProg, 'uScroll'),
    uMouse: gl.getUniformLocation(ptProg, 'uMouse'),
    uAspect: gl.getUniformLocation(ptProg, 'uAspect')
  };

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = Math.floor(state.width * dpr);
    canvas.height = Math.floor(state.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  window.addEventListener('resize', resize);
  resize();

  var lastTime = performance.now();
  function render(now) {
    var dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Smooth damping
    state.mouseX += (state.targetMouseX - state.mouseX) * 0.06;
    state.mouseY += (state.targetMouseY - state.mouseY) * 0.06;
    state.scroll += (state.targetScroll - state.scroll) * 0.08;
    state.hold += (state.targetHold - state.hold) * 0.085;
    state.time += dt * (1.0 + state.hold * 2.1);

    var aspect = canvas.width / Math.max(1, canvas.height);

    // 1. Backdrop volumetric gradient
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(bgProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(bgLoc.aPos);
    gl.vertexAttribPointer(bgLoc.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(bgLoc.uTime, state.time);
    gl.uniform1f(bgLoc.uScroll, state.scroll);
    gl.uniform1f(bgLoc.uHold, state.hold);
    gl.uniform2f(bgLoc.uMouse, state.mouseX, state.mouseY);
    gl.uniform2f(bgLoc.uRes, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // 2. Glossy 3D Ribbons
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(ribbonProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, ribbonVBuf);
    gl.enableVertexAttribArray(rbLoc.aGrid);
    gl.vertexAttribPointer(rbLoc.aGrid, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribbonIBuf);

    gl.uniform1f(rbLoc.uTime, state.time);
    gl.uniform1f(rbLoc.uScroll, state.scroll);
    gl.uniform1f(rbLoc.uHold, state.hold);
    gl.uniform2f(rbLoc.uMouse, state.mouseX, state.mouseY);
    gl.uniform1f(rbLoc.uAspect, aspect);

    for (var r = 0; r < ribbons.length; r++) {
      var rb = ribbons[r];
      gl.uniform4fv(rbLoc.uParams, rb.params);
      gl.uniform3fv(rbLoc.uTilt, rb.tilt);
      gl.uniform3fv(rbLoc.uColorA, rb.colA);
      gl.uniform3fv(rbLoc.uColorB, rb.colB);
      gl.uniform3fv(rbLoc.uRimColor, rb.rim);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    }

    // 3. Floating Luminous Particles
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(ptProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf);
    gl.enableVertexAttribArray(ptLoc.aSeed);
    gl.vertexAttribPointer(ptLoc.aSeed, 3, gl.FLOAT, false, 0, 0);
    gl.uniform1f(ptLoc.uTime, state.time);
    gl.uniform1f(ptLoc.uHold, state.hold);
    gl.uniform1f(ptLoc.uScroll, state.scroll);
    gl.uniform2f(ptLoc.uMouse, state.mouseX, state.mouseY);
    gl.uniform1f(ptLoc.uAspect, aspect);
    gl.drawArrays(gl.POINTS, 0, ptCount);

    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);

  /* ------------------------------------------------------------------------
     Fallback 2D Canvas Renderer (in case WebGL is disabled)
     ------------------------------------------------------------------------ */
  function initFallback2D(cvs, st) {
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    function resize2D() {
      cvs.width = window.innerWidth;
      cvs.height = window.innerHeight;
    }
    window.addEventListener('resize', resize2D);
    resize2D();

    function draw2D(now) {
      var t = now * 0.001;
      st.hold += (st.targetHold - st.hold) * 0.08;
      var w = cvs.width, h = cvs.height;
      ctx.fillStyle = '#101421';
      ctx.fillRect(0, 0, w, h);

      var colors = [
        ['rgba(14,74,94,0.55)', 'rgba(34,211,238,0.35)'],
        ['rgba(14,124,102,0.5)', 'rgba(84,240,204,0.45)'],
        ['rgba(84,240,204,0.32)', 'rgba(14,74,94,0.55)']
      ];
      for (var k = 0; k < 3; k++) {
        ctx.beginPath();
        var grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, colors[k][0]);
        grad.addColorStop(1, colors[k][1]);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 110 + k * 35 + st.hold * 40;
        ctx.lineCap = 'round';
        for (var x = -100; x <= w + 100; x += 40) {
          var y = h * (0.3 + k * 0.22) + Math.sin(x * 0.003 + t * (0.7 + k * 0.25) + k * 2) * (90 + st.hold * 60);
          if (x === -100) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      requestAnimationFrame(draw2D);
    }
    requestAnimationFrame(draw2D);
  }
})();
