/* Portrait generator: painted portraits via the Cloudflare worker, or the reader's own image,
   cropped to a square and printed at 36 x 36 mm. */
(function () {
  'use strict';

  // Address of the Cloudflare worker. Empty = painting service not connected yet:
  // the page then offers the copy-the-description route only.
  var WORKER_URL = window.HERO_WORKER_URL || '';

  var OPTIONS = window.HERO_OPTIONS;
  var NS = 'http://www.w3.org/2000/svg';
  var PAPER = { A4: [210, 297], letter: [215.9, 279.4] };
  var PORTRAIT_MM = 36, OUT_PX = 1024;

  var $ = function (id) { return document.getElementById(id); };
  var form = $('paint-form'), statusEl = $('paint-status'), promptEl = $('prompt-text');
  var resultBox = $('result'), canvas = $('crop'), ctx = canvas.getContext('2d'), zoomEl = $('zoom');
  var pageStyle = document.createElement('style'); document.head.appendChild(pageStyle);

  // ---------- tabs ----------
  var tabs = ['paint', 'upload', 'classic'];
  tabs.forEach(function (t) {
    $('tab-' + t).addEventListener('click', function () { showTab(t); });
  });
  function showTab(t) {
    tabs.forEach(function (x) {
      $('tab-' + x).setAttribute('aria-selected', x === t ? 'true' : 'false');
      $('panel-' + x).hidden = x !== t;
    });
  }

  // ---------- menus ----------
  var DEFAULTS = { species: 'human', presentation: 'woman', age: 'young', skin: 'olive', hair: 'braid', hairColour: 'dark-brown',
    facialHair: 'none', eyes: 'green', 'class': 'ranger', expression: 'determined', background: 'forest' };
  var state = {};
  for (var k in DEFAULTS) state[k] = DEFAULTS[k];

  function buildMenus() {
    form.innerHTML = '';
    var sp = state.species;
    OPTIONS.fields.forEach(function (f) {
      if (!heroFieldActive(f, sp)) return;
      var opts = f.options.filter(function (o) { return heroAllowed(o, sp); });
      if (!opts.some(function (o) { return o.id === state[f.id]; })) state[f.id] = opts[0].id;
      var lab = document.createElement('label');
      lab.textContent = f.label;
      var sel = document.createElement('select');
      sel.name = f.id;
      opts.forEach(function (o) {
        var op = document.createElement('option'); op.value = o.id; op.textContent = o.label;
        if (o.id === state[f.id]) op.selected = true;
        sel.appendChild(op);
      });
      sel.addEventListener('change', function () {
        state[f.id] = sel.value;
        if (f.id === 'species') buildMenus(); else updatePrompt();
      });
      lab.appendChild(sel);
      form.appendChild(lab);
    });
    updatePrompt();
  }

  function updatePrompt() {
    var r = heroPrompt(OPTIONS, state);
    promptEl.value = r.prompt || '';
  }

  function randomise() {
    var sp = OPTIONS.fields[0].options[Math.floor(Math.random() * OPTIONS.fields[0].options.length)].id;
    state.species = sp;
    OPTIONS.fields.forEach(function (f) {
      if (f.id === 'species' || !heroFieldActive(f, sp)) return;
      var opts = f.options.filter(function (o) { return heroAllowed(o, sp); });
      if (f.id === 'facialHair' && state.presentation !== 'man' && Math.random() < .8) { state[f.id] = 'none'; return; }
      state[f.id] = opts[Math.floor(Math.random() * opts.length)].id;
    });
    buildMenus();
  }

  // ---------- painting ----------
  var lastSeed = null, busy = false;
  function setStatus(msg, err) { statusEl.textContent = msg; statusEl.className = 'gen-status' + (err ? ' err' : ''); }

  function paint() {
    if (busy) return;
    if (!WORKER_URL) {
      setStatus('The painting service is not connected yet. You can still use another AI tool with the description below.', true);
      $('fallback').open = true;
      return;
    }
    busy = true; $('btn-paint').disabled = true;
    setStatus('Painting your hero… this takes about ten seconds.');
    fetch(WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ choice: state })
    }).then(function (res) {
      return res.json().catch(function () { return { error: 'failed' }; });
    }).then(function (data) {
      if (data && data.image) {
        lastSeed = data.seed;
        loadImage('data:image/jpeg;base64,' + data.image, true);
        setStatus('Done. Not quite right? Change a choice and paint again.');
        $('btn-paint').textContent = 'Paint again';
      } else {
        var e = data && data.error;
        if (e === 'visitor-limit') setStatus('You have used today’s ' + (data.limit || '') + ' paintings. Come back tomorrow, or use another AI tool with the description below.', true);
        else if (e === 'daily-limit') setStatus('The painters have used all of today’s free paintings. Try again tomorrow, or use another AI tool with the description below.', true);
        else setStatus('The painting did not work this time. Please try again in a moment.', true);
        if (e === 'visitor-limit' || e === 'daily-limit') $('fallback').open = true;
      }
    }).catch(function () {
      setStatus('Could not reach the painting service. Check your connection, or use another AI tool with the description below.', true);
      $('fallback').open = true;
    }).then(function () { busy = false; $('btn-paint').disabled = false; });
  }

  $('btn-paint').addEventListener('click', paint);
  $('btn-random').addEventListener('click', randomise);
  $('btn-copy').addEventListener('click', function () {
    promptEl.select();
    var done = function () { $('btn-copy').textContent = 'Copied'; setTimeout(function () { $('btn-copy').textContent = 'Copy the description'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(promptEl.value).then(done, function () { document.execCommand('copy'); done(); });
    else { document.execCommand('copy'); done(); }
  });

  // ---------- upload ----------
  var drop = $('drop'), file = $('file');
  file.addEventListener('change', function () { if (file.files[0]) readFile(file.files[0]); });
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) {
    e.preventDefault();
    if (e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]);
  });
  function readFile(f) {
    if (!/^image\//.test(f.type)) return;
    var r = new FileReader();
    r.onload = function () { loadImage(r.result, false); };
    r.readAsDataURL(f);
  }

  // ---------- crop ----------
  var img = null, view = { scale: 1, x: 0, y: 0 };   // scale relative to "cover"; x/y = crop centre in image px
  function cover() { return canvas.width / Math.min(img.width, img.height); }
  function clamp() {
    var s = cover() * view.scale, half = canvas.width / 2 / s;
    view.x = Math.min(Math.max(view.x, half), img.width - half);
    view.y = Math.min(Math.max(view.y, half), img.height - half);
  }
  function drawCrop(target, size) {
    var c = target.getContext('2d');
    var s = cover() * view.scale * (size / canvas.width);
    c.fillStyle = '#222'; c.fillRect(0, 0, size, size);
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, size / 2 - view.x * s, size / 2 - view.y * s, img.width * s, img.height * s);
  }
  function redraw() {
    if (!img) return;
    drawCrop(canvas, canvas.width);
    // guide: the frame on p3 shows the inner square; mark the edge lightly
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.setLineDash([10, 8]); ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2); ctx.setLineDash([]);
    renderSheet();
  }
  function loadImage(src, painted) {
    var im = new Image();
    im.onload = function () {
      img = im;
      // painted portraits are head-and-shoulders: zoom in a little towards the face
      view.scale = painted ? 1.25 : 1;
      view.x = img.width / 2;
      view.y = painted ? img.height * 0.44 : img.height / 2;
      zoomEl.value = view.scale;
      clamp();
      resultBox.hidden = false;
      redraw();
      if (!painted) resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    im.src = src;
  }
  zoomEl.addEventListener('input', function () { view.scale = parseFloat(zoomEl.value); clamp(); redraw(); });
  var drag = null;
  canvas.addEventListener('pointerdown', function (e) {
    if (!img) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var k = canvas.width / canvas.getBoundingClientRect().width / (cover() * view.scale);
    view.x = drag.vx - (e.clientX - drag.x) * k;
    view.y = drag.vy - (e.clientY - drag.y) * k;
    clamp(); redraw();
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) { canvas.addEventListener(ev, function () { drag = null; }); });
  canvas.addEventListener('wheel', function (e) {
    if (!img) return;
    e.preventDefault();
    view.scale = Math.min(3, Math.max(1, view.scale * (e.deltaY < 0 ? 1.06 : 1 / 1.06)));
    zoomEl.value = view.scale; clamp(); redraw();
  }, { passive: false });

  function croppedDataURL(type) {
    var c = document.createElement('canvas'); c.width = c.height = OUT_PX;
    drawCrop(c, OUT_PX);
    return c.toDataURL(type || 'image/jpeg', 0.92);
  }

  // ---------- print sheet ----------
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function selectedPaper() {
    var r = document.querySelector('input[name=paper]:checked');
    return r ? r.value : 'A4';
  }
  function renderSheet() {
    if (!img) return;
    var paper = selectedPaper(), P = PAPER[paper], W = P[0], H = P[1];
    var n = parseInt($('copies').value, 10), cols = Math.min(n, 3), rows = Math.ceil(n / cols);
    var gap = 12, blockW = cols * PORTRAIT_MM + (cols - 1) * gap;
    var x0 = (W - blockW) / 2, y0 = 30;
    var svg = el('svg', { xmlns: NS, viewBox: '0 0 ' + W + ' ' + H, width: W + 'mm', height: H + 'mm' });
    el('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg);
    var src = croppedDataURL('image/jpeg');
    for (var i = 0; i < n; i++) {
      var x = x0 + (i % cols) * (PORTRAIT_MM + gap), y = y0 + Math.floor(i / cols) * (PORTRAIT_MM + gap);
      var im = el('image', { x: x, y: y, width: PORTRAIT_MM, height: PORTRAIT_MM, preserveAspectRatio: 'xMidYMid slice' }, svg);
      im.setAttribute('href', src);
      el('rect', { x: x, y: y, width: PORTRAIT_MM, height: PORTRAIT_MM, fill: 'none', stroke: '#6e5e49', 'stroke-width': .25, 'stroke-dasharray': '1.2 .9' }, svg);
    }
    var t = el('text', { x: W / 2, y: y0 + rows * (PORTRAIT_MM + gap) + 4, 'text-anchor': 'middle', 'font-family': 'EB Garamond, serif', 'font-size': 3.4, fill: '#6e5e49' }, svg);
    t.textContent = 'Cut along the dashed lines. Each portrait is 36 × 36 mm and fits the frame on page 3.';
    var t2 = el('text', { x: W / 2, y: y0 + rows * (PORTRAIT_MM + gap) + 9, 'text-anchor': 'middle', 'font-family': 'EB Garamond, serif', 'font-size': 3, fill: '#9c8a6e' }, svg);
    t2.textContent = 'The Chronicle of: A Hero’s Journal · hero.jimemm.com';
    var box = $('sheet'); box.innerHTML = ''; box.appendChild(svg);
    pageStyle.textContent = '@page { size: ' + (paper === 'A4' ? 'A4' : 'letter') + ' portrait; margin: 0; }';
  }
  $('copies').addEventListener('change', renderSheet);
  document.querySelectorAll('input[name=paper]').forEach(function (r) { r.addEventListener('change', renderSheet); });
  $('btn-print').addEventListener('click', function () { renderSheet(); window.print(); });
  $('btn-png').addEventListener('click', function () {
    var a = document.createElement('a');
    a.href = croppedDataURL('image/png');
    a.download = 'hero-portrait.png';
    document.body.appendChild(a); a.click(); a.remove();
  });

  buildMenus();
})();
