/* Bookmark sheet generator. Everything is drawn as SVG in millimetres, so it prints
   at true size and stays sharp. Names never leave the browser. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var PAPER = { A4: [210, 297], letter: [215.9, 279.4] };
  var BW = 50, BH = 200, COUNT = 4;          // bookmark size (mm) and bookmarks per sheet

  var form = document.getElementById('bm-form');
  var sheetBox = document.getElementById('sheet');
  var printBtn = document.getElementById('bm-print');
  var pageStyle = document.createElement('style');
  document.head.appendChild(pageStyle);

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // Shared paint: leather texture, gold, wax
  function defs(svg) {
    var d = el('defs', {}, svg);

    var gold = el('linearGradient', { id: 'gold', x1: 0, y1: 0, x2: 1, y2: 1 }, d);
    [['0', '#e6c57d'], ['.45', '#c39a4d'], ['.7', '#a37b36'], ['1', '#d9b56a']].forEach(function (s) {
      el('stop', { offset: s[0], 'stop-color': s[1] }, gold);
    });

    var vig = el('radialGradient', { id: 'vignette', cx: '.5', cy: '.45', r: '.75' }, d);
    el('stop', { offset: '0', 'stop-color': '#6a4a2c', 'stop-opacity': '.35' }, vig);
    el('stop', { offset: '.6', 'stop-color': '#2a1c10', 'stop-opacity': '0' }, vig);
    el('stop', { offset: '1', 'stop-color': '#1a1008', 'stop-opacity': '.65' }, vig);

    var wax = el('radialGradient', { id: 'wax', cx: '.42', cy: '.38', r: '.7' }, d);
    el('stop', { offset: '0', 'stop-color': '#b8323a' }, wax);
    el('stop', { offset: '.55', 'stop-color': '#8e1f26' }, wax);
    el('stop', { offset: '1', 'stop-color': '#5e1015' }, wax);

    var waxIn = el('radialGradient', { id: 'waxIn', cx: '.5', cy: '.6', r: '.65' }, d);
    el('stop', { offset: '0', 'stop-color': '#9a242c' }, waxIn);
    el('stop', { offset: '1', 'stop-color': '#6e141a' }, waxIn);

    // Leather: blotchy mid-scale noise plus fine grain, tinted brown
    var f = el('filter', { id: 'leather', x: 0, y: 0, width: 1, height: 1, filterUnits: 'objectBoundingBox',
      'color-interpolation-filters': 'sRGB' }, d);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.09 0.07', numOctaves: 4, seed: 7, result: 'blot' }, f);
    el('feColorMatrix', { in: 'blot', type: 'matrix', result: 'blotTint',
      values: '0 0 0 0 0.16  0 0 0 0 0.10  0 0 0 0 0.05  0 0 0 -1.1 1.05' }, f);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '1.6', numOctaves: 2, seed: 3, result: 'grain' }, f);
    el('feColorMatrix', { in: 'grain', type: 'matrix', result: 'grainTint',
      values: '0 0 0 0 0.10  0 0 0 0 0.06  0 0 0 0 0.03  0 0 0 -0.9 0.62' }, f);
    el('feFlood', { 'flood-color': '#4a3321', result: 'base' }, f);
    el('feComposite', { in: 'blotTint', in2: 'base', operator: 'over', result: 'a' }, f);
    el('feComposite', { in: 'grainTint', in2: 'a', operator: 'over' }, f);
  }

  function diamond(g, cx, cy, s) {
    el('rect', { x: cx - s / 2, y: cy - s / 2, width: s, height: s, fill: 'url(#gold)',
      transform: 'rotate(45 ' + cx + ' ' + cy + ')' }, g);
  }

  function curl(g, x, y, sx, sy) {
    // small corner flourish, mirrored with sx / sy
    var p = 'M ' + x + ' ' + (y + sy * 7) + ' Q ' + x + ' ' + y + ' ' + (x + sx * 7) + ' ' + y;
    el('path', { d: p, fill: 'none', stroke: 'url(#gold)', 'stroke-width': .35 }, g);
    el('circle', { cx: x + sx * 2.6, cy: y + sy * 2.6, r: .55, fill: 'url(#gold)' }, g);
  }

  function seal(g, cx, cy) {
    // wax blob with a wavy edge
    var pts = [], steps = 120, R = 10.8;
    for (var i = 0; i <= steps; i++) {
      var a = (i / steps) * Math.PI * 2;
      var r = R + 0.55 * Math.sin(a * 9 + 0.5) + 0.35 * Math.sin(a * 14 + 2.1) + 0.3 * Math.sin(a * 4 + 1.3);
      pts.push((cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2));
    }
    // drips
    [[-4.2, 16, 1.5], [1.2, 24, 1.9], [5.6, 13, 1.2]].forEach(function (dd) {
      var x = cx + dd[0], len = dd[1], w = dd[2];
      el('path', { d: 'M ' + (x - w) + ' ' + (cy + 6) + ' L ' + (x - w * .8) + ' ' + (cy + len) +
        ' A ' + (w * 1.05) + ' ' + (w * 1.05) + ' 0 1 0 ' + (x + w * .8) + ' ' + (cy + len) +
        ' L ' + (x + w) + ' ' + (cy + 6) + ' Z', fill: 'url(#wax)' }, g);
      el('ellipse', { cx: x - w * .35, cy: cy + len - .2, rx: w * .28, ry: w * .5, fill: '#e07a7a', opacity: .45 }, g);
    });
    el('path', { d: 'M ' + pts.join(' L ') + ' Z', fill: 'url(#wax)' }, g);
    el('circle', { cx: cx, cy: cy, r: 8.2, fill: 'url(#waxIn)', stroke: '#5a0f14', 'stroke-width': .5 }, g);
    el('circle', { cx: cx, cy: cy, r: 8.9, fill: 'none', stroke: '#c94a4f', 'stroke-width': .3, opacity: .6 }, g);

    // embossed d20
    var hex = [], k;
    for (k = 0; k < 6; k++) {
      var ang = -Math.PI / 2 + k * Math.PI / 3;
      hex.push([cx + 5.6 * Math.cos(ang), cy + 5.6 * Math.sin(ang)]);
    }
    var t = [[cx, cy - 2.9], [cx - 3.1, cy + 2.4], [cx + 3.1, cy + 2.4]];
    var lines = [[hex[0], t[0]], [t[0], hex[1]], [t[0], hex[5]], [t[1], hex[5]], [t[1], hex[4]], [t[1], hex[3]],
      [t[2], hex[1]], [t[2], hex[2]], [t[2], hex[3]], [t[0], t[1]], [t[1], t[2]], [t[2], t[0]]];
    function draw(dx, dy, color, w) {
      var dpath = 'M ' + hex.map(function (p) { return (p[0] + dx).toFixed(2) + ' ' + (p[1] + dy).toFixed(2); }).join(' L ') + ' Z';
      lines.forEach(function (l) {
        dpath += ' M ' + (l[0][0] + dx).toFixed(2) + ' ' + (l[0][1] + dy).toFixed(2) + ' L ' + (l[1][0] + dx).toFixed(2) + ' ' + (l[1][1] + dy).toFixed(2);
      });
      el('path', { d: dpath, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linejoin': 'round' }, g);
    }
    draw(.18, .18, '#d0575c', .35);   // highlight
    draw(0, 0, '#4a0a0f', .4);        // groove
    var num = el('text', { x: cx, y: cy + 1.55, 'text-anchor': 'middle', 'font-family': 'IM Fell English, serif',
      'font-size': 2.2, fill: '#4a0a0f' }, g);
    num.textContent = '20';
    // gloss
    el('ellipse', { cx: cx - 4.5, cy: cy - 6.2, rx: 3, ry: 1.2, fill: '#ffffff', opacity: .18,
      transform: 'rotate(-30 ' + (cx - 4.5) + ' ' + (cy - 6.2) + ')' }, g);
  }

  function bookmark(svg, x0, y0, name) {
    var g = el('g', { transform: 'translate(' + x0 + ' ' + y0 + ')' }, svg);
    el('rect', { x: 0, y: 0, width: BW, height: BH, filter: 'url(#leather)' }, g);
    el('rect', { x: 0, y: 0, width: BW, height: BH, fill: 'url(#vignette)' }, g);

    // frames
    el('rect', { x: 3, y: 3, width: BW - 6, height: BH - 6, fill: 'none', stroke: 'url(#gold)', 'stroke-width': .6 }, g);
    el('rect', { x: 4.4, y: 4.4, width: BW - 8.8, height: BH - 8.8, fill: 'none', stroke: 'url(#gold)', 'stroke-width': .25, opacity: .8 }, g);
    [[3, 3], [BW - 3, 3], [3, BH - 3], [BW - 3, BH - 3]].forEach(function (c) { diamond(g, c[0], c[1], 2.4); });
    diamond(g, BW / 2, 3, 1.5); diamond(g, BW / 2, BH - 3, 1.5);
    curl(g, 6.5, 6.5, 1, 1); curl(g, BW - 6.5, 6.5, -1, 1); curl(g, 6.5, BH - 6.5, 1, -1); curl(g, BW - 6.5, BH - 6.5, -1, -1);

    // title
    var t = el('text', { x: BW / 2, y: 27, 'text-anchor': 'middle', 'font-family': 'IM Fell English, serif',
      'font-style': 'italic', 'font-size': 5.4, fill: 'url(#gold)' }, g);
    t.textContent = 'The Chronicle of';
    el('line', { x1: 13, y1: 32, x2: 22.6, y2: 32, stroke: '#c39a4d', 'stroke-width': .3 }, g);
    el('line', { x1: 27.4, y1: 32, x2: 37, y2: 32, stroke: '#c39a4d', 'stroke-width': .3 }, g);
    diamond(g, BW / 2, 32, 1.3);

    seal(g, BW / 2, 62);

    // name plate
    var py = 118, ph = 20;
    el('rect', { x: 6.5, y: py, width: BW - 13, height: ph, fill: '#2c1d12', 'fill-opacity': .35, stroke: 'url(#gold)', 'stroke-width': .5 }, g);
    el('rect', { x: 7.6, y: py + 1.1, width: BW - 15.2, height: ph - 2.2, fill: 'none', stroke: 'url(#gold)', 'stroke-width': .2, opacity: .8 }, g);
    diamond(g, 6.5, py + ph / 2, 1.8); diamond(g, BW - 6.5, py + ph / 2, 1.8);
    if (name) {
      var nt = el('text', { x: BW / 2, y: py + ph / 2 + 1.9, 'text-anchor': 'middle', 'font-family': 'IM Fell English, serif',
        'font-size': 5.6, fill: 'url(#gold)', 'class': 'bm-name', 'data-cy': py + ph / 2 }, g);
      nt.textContent = name;
    }

    // bottom line
    var b = el('text', { x: BW / 2, y: BH - 17, 'text-anchor': 'middle', 'font-family': 'IM Fell English SC, serif',
      'font-size': 3.3, 'letter-spacing': .35, fill: 'url(#gold)' }, g);
    b.textContent = 'A Hero’s Journal';
    return g;
  }

  // Fit a name in the plate: shrink a little, and if it would get too small, split it over two lines.
  function fitNames(svg) {
    var maxW = BW - 19, MAX = 5.6, MIN1 = 4.2, MIN2 = 2.8;
    svg.querySelectorAll('.bm-name').forEach(function (t) {
      var name = t.textContent, cy = parseFloat(t.getAttribute('data-cy'));
      t.setAttribute('font-size', MAX);
      var w = t.getComputedTextLength();
      var size = w > maxW ? MAX * maxW / w : MAX;
      var words = name.split(/\s+/);
      if (size >= MIN1 || words.length < 2) {
        size = Math.max(MIN2, size);
        t.setAttribute('font-size', size.toFixed(2));
        t.setAttribute('y', (cy + size * 0.34).toFixed(2));
        return;
      }
      // two lines, split at the space closest to the middle
      var best = 1, bestDiff = Infinity;
      for (var k = 1; k < words.length; k++) {
        var d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length);
        if (d < bestDiff) { bestDiff = d; best = k; }
      }
      var l1 = words.slice(0, best).join(' '), l2 = words.slice(best).join(' ');
      t.textContent = '';
      var s1 = el('tspan', { x: BW / 2 }, t); s1.textContent = l1;
      var s2 = el('tspan', { x: BW / 2 }, t); s2.textContent = l2;
      t.setAttribute('font-size', MAX);
      var wl = Math.max(s1.getComputedTextLength(), s2.getComputedTextLength());
      size = Math.max(MIN2, Math.min(4.8, MAX * maxW / wl));
      t.setAttribute('font-size', size.toFixed(2));
      var lead = size * 1.1;
      s1.setAttribute('y', (cy - lead / 2 + size * 0.34).toFixed(2));
      s2.setAttribute('y', (cy + lead / 2 + size * 0.34).toFixed(2));
      t.removeAttribute('y');
    });
  }

  function names() {
    var same = form.same.checked;
    var first = form.n0.value.trim();
    var out = [];
    for (var i = 0; i < COUNT; i++) out.push(same ? first : form['n' + i].value.trim());
    for (var j = 1; j < COUNT; j++) form['n' + j].disabled = same;
    return out;
  }

  function render() {
    var paper = form.paper.value;
    var P = PAPER[paper];
    var W = P[0], H = P[1];
    var bx = (W - BW * COUNT) / 2, by = (H - BH) / 2;

    var svg = el('svg', { xmlns: NS, viewBox: '0 0 ' + W + ' ' + H, width: W + 'mm', height: H + 'mm',
      role: 'img', 'aria-label': 'Sheet of four bookmarks' });
    el('rect', { x: 0, y: 0, width: W, height: H, fill: '#ffffff' }, svg);
    defs(svg);
    var list = names();
    for (var i = 0; i < COUNT; i++) bookmark(svg, bx + i * BW, by, list[i]);

    // cut marks above and below every vertical cut line
    for (var c = 0; c <= COUNT; c++) {
      var x = bx + c * BW;
      el('line', { x1: x, y1: by - 12, x2: x, y2: by - 3, stroke: '#000', 'stroke-width': .2 }, svg);
      el('line', { x1: x, y1: by + BH + 3, x2: x, y2: by + BH + 12, stroke: '#000', 'stroke-width': .2 }, svg);
    }
    var note = el('text', { x: W / 2, y: by + BH + 20, 'text-anchor': 'middle', 'font-family': 'EB Garamond, serif',
      'font-size': 3, fill: '#777' }, svg);
    note.textContent = 'Cut along the dark edges and between the marks. Each bookmark: 50 × 200 mm. hero.jimemm.com';

    sheetBox.innerHTML = '';
    sheetBox.appendChild(svg);
    fitNames(svg);

    pageStyle.textContent = '@page { size: ' + (paper === 'A4' ? 'A4' : 'letter') + ' portrait; margin: 0; }' +
      '@media print { .sheet svg { width: ' + W + 'mm !important; height: ' + H + 'mm !important; } }';
  }

  form.addEventListener('input', render);
  form.addEventListener('change', render);
  printBtn.addEventListener('click', function () {
    fontsReady.then(function () { render(); window.print(); });
  });

  // First draw once the fonts are in, so names are measured with the right font
  var fontsReady = document.fonts && document.fonts.load ? Promise.all([
    document.fonts.load('italic 10px "IM Fell English"'),
    document.fonts.load('10px "IM Fell English"'),
    document.fonts.load('10px "IM Fell English SC"'),
    document.fonts.load('10px "EB Garamond"')
  ]).catch(function () {}) : Promise.resolve();
  render();
  fontsReady.then(render);
})();
