/* Bookmark sheet generator.
   Every design is drawn as SVG in millimetres (one bookmark = 50 x 200), so it prints at
   true size and stays sharp. Names never leave the browser. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var PAPER = { A4: [210, 297], letter: [215.9, 279.4] };
  var BW = 50, BH = 200, MAXSEL = 4;
  var ICONS = window.GAME_ICONS || {};
  var GOLD = '#c39a4d';

  // ---------- helpers ----------
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, attrs) {
    var a = { x: x, y: y, 'text-anchor': 'middle' };
    for (var k in attrs) a[k] = attrs[k];
    var t = el('text', a, parent);
    t.textContent = str;
    return t;
  }
  function icon(parent, id, x, y, size, attrs) {
    var g = el('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + (size / 512) + ')', fill: 'url(#gold)' }, parent);
    for (var k in attrs) g.setAttribute(k, attrs[k]);
    g.innerHTML = ICONS[id] || '';
    return g;
  }
  function diamond(g, cx, cy, s, fill) {
    el('rect', { x: cx - s / 2, y: cy - s / 2, width: s, height: s, fill: fill || 'url(#gold)',
      transform: 'rotate(45 ' + cx + ' ' + cy + ')' }, g);
  }
  function curl(g, x, y, sx, sy) {
    el('path', { d: 'M ' + x + ' ' + (y + sy * 7) + ' Q ' + x + ' ' + y + ' ' + (x + sx * 7) + ' ' + y,
      fill: 'none', stroke: GOLD, 'stroke-width': .35 }, g);
    el('circle', { cx: x + sx * 2.6, cy: y + sy * 2.6, r: .55, fill: 'url(#gold)' }, g);
  }
  function stars(g, list) {
    list.forEach(function (s) { el('circle', { cx: s[0], cy: s[1], r: s[2] || .28, fill: '#f1dca6', opacity: s[3] || .8 }, g); });
  }
  function crescent(g, cx, cy, r, id) {
    var m = el('mask', { id: id }, g);
    el('rect', { x: cx - r - 1, y: cy - r - 1, width: 2 * r + 2, height: 2 * r + 2, fill: '#000' }, m);
    el('circle', { cx: cx, cy: cy, r: r, fill: '#fff' }, m);
    el('circle', { cx: cx + r * .45, cy: cy - r * .3, r: r * .85, fill: '#000' }, m);
    el('circle', { cx: cx, cy: cy, r: r, fill: '#f1dca6', mask: 'url(#' + id + ')' }, g);
  }

  // ---------- designs and shared paint (one hidden SVG in the page) ----------
  var DESIGNS = [
    { id: 'chronicle', label: 'The Chronicle', base: '#4a3321' },
    { id: 'character', label: 'My Character', base: '#5c1d1f' },
    { id: 'spells', label: 'Spells & Powers', base: '#1f3557' },
    { id: 'story', label: 'The Story', base: '#1e4a40' },
    { id: 'locations', label: 'Visited Locations', base: '#6e4a16' },
    { id: 'network', label: 'My Network', base: '#3e2747' },
    { id: 'companions', label: 'Companions', base: '#5f301d' }
  ];

  function buildDefs() {
    var svg = el('svg', { 'class': 'bm-defs', 'aria-hidden': 'true', focusable: 'false', width: 0, height: 0 });
    var d = el('defs', {}, svg);
    var gold = el('linearGradient', { id: 'gold', x1: 0, y1: 0, x2: 1, y2: 1 }, d);
    [['0', '#e6c57d'], ['.45', '#c39a4d'], ['.7', '#a37b36'], ['1', '#d9b56a']].forEach(function (s) {
      el('stop', { offset: s[0], 'stop-color': s[1] }, gold);
    });
    var vig = el('radialGradient', { id: 'vignette', cx: '.5', cy: '.45', r: '.75' }, d);
    el('stop', { offset: '0', 'stop-color': '#ffffff', 'stop-opacity': '.07' }, vig);
    el('stop', { offset: '.6', 'stop-color': '#000000', 'stop-opacity': '0' }, vig);
    el('stop', { offset: '1', 'stop-color': '#000000', 'stop-opacity': '.55' }, vig);
    var glow = el('radialGradient', { id: 'glow', cx: '.5', cy: '.5', r: '.5' }, d);
    el('stop', { offset: '0', 'stop-color': '#f3d98f', 'stop-opacity': '.55' }, glow);
    el('stop', { offset: '1', 'stop-color': '#f3d98f', 'stop-opacity': '0' }, glow);
    var wax = el('radialGradient', { id: 'wax', cx: '.42', cy: '.38', r: '.7' }, d);
    el('stop', { offset: '0', 'stop-color': '#b8323a' }, wax);
    el('stop', { offset: '.55', 'stop-color': '#8e1f26' }, wax);
    el('stop', { offset: '1', 'stop-color': '#5e1015' }, wax);
    var waxIn = el('radialGradient', { id: 'waxIn', cx: '.5', cy: '.6', r: '.65' }, d);
    el('stop', { offset: '0', 'stop-color': '#9a242c' }, waxIn);
    el('stop', { offset: '1', 'stop-color': '#6e141a' }, waxIn);
    var ground = el('linearGradient', { id: 'ground', x1: 0, y1: 0, x2: 0, y2: 1 }, d);
    el('stop', { offset: '0', 'stop-color': '#000', 'stop-opacity': '.28' }, ground);
    el('stop', { offset: '.75', 'stop-color': '#000', 'stop-opacity': '.18' }, ground);
    el('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': '0' }, ground);
    var parch = el('linearGradient', { id: 'parchment', x1: 0, y1: 0, x2: 1, y2: 1 }, d);
    el('stop', { offset: '0', 'stop-color': '#f1e2bf' }, parch);
    el('stop', { offset: '1', 'stop-color': '#dcc48f' }, parch);

    DESIGNS.forEach(function (ds) {        // one dyed-leather filter per design colour
      var f = el('filter', { id: 'leather-' + ds.id, x: 0, y: 0, width: 1, height: 1, filterUnits: 'objectBoundingBox',
        'color-interpolation-filters': 'sRGB' }, d);
      el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.09 0.07', numOctaves: 4, seed: 7, result: 'blot' }, f);
      el('feColorMatrix', { in: 'blot', type: 'matrix', result: 'blotTint',
        values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 0.75' }, f);
      el('feTurbulence', { type: 'fractalNoise', baseFrequency: '1.6', numOctaves: 2, seed: 3, result: 'grain' }, f);
      el('feColorMatrix', { in: 'grain', type: 'matrix', result: 'grainTint',
        values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 0.5' }, f);
      el('feFlood', { 'flood-color': ds.base, result: 'base' }, f);
      el('feComposite', { in: 'blotTint', in2: 'base', operator: 'over', result: 'a' }, f);
      el('feComposite', { in: 'grainTint', in2: 'a', operator: 'over' }, f);
    });
    document.body.insertBefore(svg, document.body.firstChild);
  }

  // ---------- the common frame ----------
  function frame(g, ds, title) {
    el('rect', { x: 0, y: 0, width: BW, height: BH, filter: 'url(#leather-' + ds.id + ')' }, g);
    el('rect', { x: 0, y: 0, width: BW, height: BH, fill: 'url(#vignette)' }, g);
    el('rect', { x: 3, y: 3, width: BW - 6, height: BH - 6, fill: 'none', stroke: 'url(#gold)', 'stroke-width': .6 }, g);
    el('rect', { x: 4.4, y: 4.4, width: BW - 8.8, height: BH - 8.8, fill: 'none', stroke: GOLD, 'stroke-width': .25, opacity: .8 }, g);
    [[3, 3], [BW - 3, 3], [3, BH - 3], [BW - 3, BH - 3]].forEach(function (c) { diamond(g, c[0], c[1], 2.4); });
    diamond(g, BW / 2, 3, 1.5); diamond(g, BW / 2, BH - 3, 1.5);
    curl(g, 6.5, 6.5, 1, 1); curl(g, BW - 6.5, 6.5, -1, 1); curl(g, 6.5, BH - 6.5, 1, -1); curl(g, BW - 6.5, BH - 6.5, -1, -1);
    if (title) {
      text(g, BW / 2, 22, title, { 'font-family': 'IM Fell English SC, serif', 'font-size': 5, fill: 'url(#gold)', 'class': 'bm-fit', 'data-maxw': 34 });
      el('line', { x1: 13, y1: 27, x2: 22.6, y2: 27, stroke: GOLD, 'stroke-width': .3 }, g);
      el('line', { x1: 27.4, y1: 27, x2: 37, y2: 27, stroke: GOLD, 'stroke-width': .3 }, g);
      diamond(g, BW / 2, 27, 1.3);
    }
  }

  function plate(g, py, name) {
    var ph = 18;
    el('rect', { x: 6.5, y: py, width: BW - 13, height: ph, fill: '#000', 'fill-opacity': .25, stroke: 'url(#gold)', 'stroke-width': .5 }, g);
    el('rect', { x: 7.6, y: py + 1.1, width: BW - 15.2, height: ph - 2.2, fill: 'none', stroke: GOLD, 'stroke-width': .2, opacity: .8 }, g);
    diamond(g, 6.5, py + ph / 2, 1.8); diamond(g, BW - 6.5, py + ph / 2, 1.8);
    if (name) text(g, BW / 2, py + ph / 2 + 1.9, name, { 'font-family': 'IM Fell English, serif', 'font-size': 5.6,
      fill: 'url(#gold)', 'class': 'bm-name', 'data-cy': py + ph / 2 });
  }

  function footer(g) {
    text(g, BW / 2, BH - 17, 'A Hero’s Journal', { 'font-family': 'IM Fell English SC, serif', 'font-size': 3.3,
      'letter-spacing': .35, fill: 'url(#gold)' });
  }

  // ---------- scenes ----------
  function sealScene(g) {
    var cx = BW / 2, cy = 62, pts = [], steps = 120, R = 10.8;
    for (var i = 0; i <= steps; i++) {
      var a = (i / steps) * Math.PI * 2;
      var r = R + 0.55 * Math.sin(a * 9 + 0.5) + 0.35 * Math.sin(a * 14 + 2.1) + 0.3 * Math.sin(a * 4 + 1.3);
      pts.push((cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2));
    }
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
    var hex = [], k;
    for (k = 0; k < 6; k++) {
      var ang = -Math.PI / 2 + k * Math.PI / 3;
      hex.push([cx + 5.6 * Math.cos(ang), cy + 5.6 * Math.sin(ang)]);
    }
    var t = [[cx, cy - 2.9], [cx - 3.1, cy + 2.4], [cx + 3.1, cy + 2.4]];
    var lines = [[hex[0], t[0]], [t[0], hex[1]], [t[0], hex[5]], [t[1], hex[5]], [t[1], hex[4]], [t[1], hex[3]],
      [t[2], hex[1]], [t[2], hex[2]], [t[2], hex[3]], [t[0], t[1]], [t[1], t[2]], [t[2], t[0]]];
    function draw(dx, dy, color, w) {
      var p = 'M ' + hex.map(function (q) { return (q[0] + dx).toFixed(2) + ' ' + (q[1] + dy).toFixed(2); }).join(' L ') + ' Z';
      lines.forEach(function (l) {
        p += ' M ' + (l[0][0] + dx).toFixed(2) + ' ' + (l[0][1] + dy).toFixed(2) + ' L ' + (l[1][0] + dx).toFixed(2) + ' ' + (l[1][1] + dy).toFixed(2);
      });
      el('path', { d: p, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linejoin': 'round' }, g);
    }
    draw(.18, .18, '#d0575c', .35);
    draw(0, 0, '#4a0a0f', .4);
    text(g, cx, cy + 1.55, '20', { 'font-family': 'IM Fell English, serif', 'font-size': 2.2, fill: '#4a0a0f' });
    el('ellipse', { cx: cx - 4.5, cy: cy - 6.2, rx: 3, ry: 1.2, fill: '#ffffff', opacity: .18,
      transform: 'rotate(-30 ' + (cx - 4.5) + ' ' + (cy - 6.2) + ')' }, g);
  }

  var SCENES = {
    // The cover: title, d20 wax seal and the name plate.
    chronicle: function (g, ds, name) {
      frame(g, ds, null);
      text(g, BW / 2, 27, 'The Chronicle of', { 'font-family': 'IM Fell English, serif', 'font-style': 'italic', 'font-size': 5.4, fill: 'url(#gold)' });
      el('line', { x1: 13, y1: 32, x2: 22.6, y2: 32, stroke: GOLD, 'stroke-width': .3 }, g);
      el('line', { x1: 27.4, y1: 32, x2: 37, y2: 32, stroke: GOLD, 'stroke-width': .3 }, g);
      diamond(g, BW / 2, 32, 1.3);
      sealScene(g);
      plate(g, 118, name);
      footer(g);
    },

    // A knight rides along the road to a castle on the hill, under the moon.
    story: function (g, ds, name, uid) {
      frame(g, ds, 'The Story');
      stars(g, [[11, 37], [16, 33.5, .2], [21, 39], [30, 35, .22], [38, 47], [9, 46, .2], [41, 34, .3]]);
      crescent(g, 36.5, 39, 3.6, 'moon-' + uid);
      el('path', { d: 'M 4.4 92 Q 12 80 22 86 T 45.6 82 L 45.6 140 L 4.4 140 Z', fill: 'url(#ground)' }, g);
      icon(g, 'hill-fort', 9, 46, 32);
      el('path', { d: 'M 24.2 77.6 C 22 86, 30 90, 31 98 S 20 110, 24 118 S 40 124, 44 131 L 35.5 131 C 33 126, 18 122, 19.5 116 S 27.5 104, 27.2 98 S 21.8 86, 23 77.6 Z',
        fill: 'url(#gold)', opacity: .35 }, g);
      el('path', { d: 'M 4.4 124 Q 16 118 28 123 T 45.6 120 L 45.6 140 L 4.4 140 Z', fill: 'url(#ground)' }, g);
      icon(g, 'pine-tree', 37, 99, 9, { opacity: .8 });
      icon(g, 'pine-tree', 40.5, 104, 7, { opacity: .65 });
      icon(g, 'mounted-knight', 6, 105, 27);
      plate(g, 146, name);
      footer(g);
    },

    // A map with a dotted trail to an X, mountains, a forest, a castle and a compass.
    locations: function (g, ds, name) {
      frame(g, ds, 'Visited Locations');
      var m = el('g', { transform: 'rotate(-2.5 25 86)' }, g);
      var p = 'M 8.5 37', i;
      for (i = 1; i <= 8; i++) p += ' L ' + (8.5 + i * 4.125).toFixed(2) + ' ' + (37 + (i % 2 ? .7 : -.3));
      for (i = 1; i <= 16; i++) p += ' L ' + (41.5 + (i % 2 ? .6 : -.4)) + ' ' + (37 + i * 6).toFixed(2);
      for (i = 7; i >= 0; i--) p += ' L ' + (8.5 + i * 4.125).toFixed(2) + ' ' + (133 + (i % 2 ? .6 : -.5));
      for (i = 15; i >= 1; i--) p += ' L ' + (8.5 + (i % 2 ? -.5 : .5)) + ' ' + (37 + i * 6).toFixed(2);
      el('path', { d: p + ' Z', fill: 'url(#parchment)', stroke: '#8a6a3a', 'stroke-width': .2 }, m);
      var ink = '#6b4a22';
      el('path', { d: 'M 8.8 60 C 14 62, 13 70, 17 74 S 13 88, 18 94 S 12 104, 8.8 108', fill: 'none', stroke: ink, 'stroke-width': .35 }, m);
      [66, 72, 78, 84, 90, 96, 102].forEach(function (y, k) {
        el('path', { d: 'M ' + (10 + (k % 2 ? -.4 : 0)) + ' ' + y + ' q 1 -.8 2 0 q 1 .8 2 0', fill: 'none', stroke: ink, 'stroke-width': .2, opacity: .7 }, m);
      });
      [[24, 58, 5], [29.5, 57, 6], [35, 59, 4.5]].forEach(function (mt) {
        var x = mt[0], y = mt[1], h = mt[2];
        el('path', { d: 'M ' + (x - h * .8) + ' ' + y + ' L ' + x + ' ' + (y - h) + ' L ' + (x + h * .8) + ' ' + y, fill: 'none', stroke: ink, 'stroke-width': .35, 'stroke-linejoin': 'round' }, m);
        el('path', { d: 'M ' + x + ' ' + (y - h) + ' L ' + (x + h * .35) + ' ' + y, fill: 'none', stroke: ink, 'stroke-width': .2 }, m);
      });
      [[22, 92], [25.5, 90], [29, 93], [24, 96]].forEach(function (t) { icon(m, 'pine-tree', t[0], t[1], 5, { fill: ink }); });
      icon(m, 'elven-castle', 30, 40, 9, { fill: ink });
      icon(m, 'compass', 31.5, 118, 9, { fill: ink, opacity: .9 });
      el('path', { d: 'M 20 126 C 16 118, 26 112, 22 104 S 33 96, 34 84 S 24 72, 26 66 S 33 56, 36 52',
        fill: 'none', stroke: '#7e2a2a', 'stroke-width': .5, 'stroke-dasharray': '1.2 1', 'stroke-linecap': 'round' }, m);
      el('circle', { cx: 20, cy: 126.5, r: .9, fill: '#7e2a2a' }, m);
      el('path', { d: 'M 35 49.5 l 2.6 2.6 M 37.6 49.5 l -2.6 2.6', stroke: '#7e2a2a', 'stroke-width': .6, 'stroke-linecap': 'round' }, m);
      plate(g, 146, name);
      footer(g);
    },

    // An open spellbook with magic rising from it under the stars.
    spells: function (g, ds, name, uid) {
      frame(g, ds, 'Spells & Powers');
      stars(g, [[10, 38], [15, 45, .2], [38, 36], [41, 47, .22], [12, 58, .2], [39, 62], [25, 34, .2]]);
      crescent(g, 12.5, 39.5, 2.6, 'moon-' + uid);
      el('ellipse', { cx: 25, cy: 100, rx: 20, ry: 26, fill: 'url(#glow)' }, g);
      icon(g, 'sparkles', 9.5, 52, 31);
      ['M 25 108 C 18 98, 31 92, 23 82 S 26 70, 21 63', 'M 22 109 C 13 101, 16 90, 12 84', 'M 29 109 C 37 100, 34 92, 39 85']
        .forEach(function (d, k) { el('path', { d: d, fill: 'none', stroke: '#f1dca6', 'stroke-width': k ? .3 : .45, opacity: .8, 'stroke-linecap': 'round' }, g); });
      icon(g, 'spell-book', 7, 100, 36);
      plate(g, 146, name);
      footer(g);
    },

    // Coat of arms: helm over a shield with crossed swords; the shield carries the hero's initial.
    character: function (g, ds, name) {
      frame(g, ds, 'My Character');
      icon(g, 'crossed-swords', 4.5, 60, 41, { opacity: .9 });
      icon(g, 'black-knight-helm', 16.5, 37, 17);
      el('path', { d: 'M 13 58 L 37 58 L 37 76 C 37 88, 30 94, 25 97 C 20 94, 13 88, 13 76 Z', fill: ds.base, stroke: 'url(#gold)', 'stroke-width': .9 }, g);
      el('path', { d: 'M 15 60 L 35 60 L 35 76 C 35 86.5, 29 92, 25 94.7 C 21 92, 15 86.5, 15 76 Z', fill: 'none', stroke: GOLD, 'stroke-width': .25 }, g);
      var initial = (name || '').trim().charAt(0).toUpperCase();
      if (initial) text(g, 25, 82, initial, { 'font-family': 'IM Fell English, serif', 'font-size': 17, fill: 'url(#gold)' });
      else diamond(g, 25, 75, 7);
      el('path', { d: 'M 7 106 L 11 102 L 39 102 L 43 106 L 39 110 L 11 110 Z', fill: 'url(#gold)', opacity: .9 }, g);
      text(g, 25, 107.1, 'Fortune favours the bold', { 'font-family': 'EB Garamond, serif', 'font-style': 'italic', 'font-size': 2.7, fill: '#2a1a10', 'class': 'bm-fit', 'data-maxw': 26 });
      stars(g, [[9, 120], [41, 118], [25, 126, .3], [15, 132, .2], [35, 131, .2]]);
      plate(g, 146, name);
      footer(g);
    },

    // The tavern sign, a handshake and the village: the people you meet.
    network: function (g, ds, name, uid) {
      frame(g, ds, 'My Network');
      stars(g, [[9, 70], [41, 68, .22], [8, 84, .2], [42, 88], [40, 76, .3], [38, 34, .2]]);
      icon(g, 'tavern-sign', 9, 35, 32);
      icon(g, 'shaking-hands', 12, 73, 26);
      icon(g, 'medieval-village-01', 6, 99, 38);
      plate(g, 146, name);
      footer(g);
    },

    // A wolf howls at the moon, an owl on a branch, a horse and a cat: beasts, familiars, mounts and pets.
    companions: function (g, ds, name) {
      frame(g, ds, 'Companions');
      stars(g, [[9, 36], [40, 38], [12, 72, .2], [38, 70, .22]]);
      icon(g, 'wolf-howl', 10, 34, 30);
      el('path', { d: 'M 43.8 92 C 38 91, 32 93, 25 91.5', fill: 'none', stroke: GOLD, 'stroke-width': .9, 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M 35 91.6 l 3 -2.5', fill: 'none', stroke: GOLD, 'stroke-width': .5 }, g);
      icon(g, 'owl', 27.5, 77, 13.5);
      icon(g, 'horse-head', 6.5, 86, 19);
      icon(g, 'cat', 23.5, 106, 19);
      [[9, 131, -20], [12.5, 125, -10], [9.5, 119, -25], [13, 113, -15]].forEach(function (q) {
        var pg = el('g', { transform: 'translate(' + q[0] + ' ' + q[1] + ') rotate(' + q[2] + ' 2.1 2.1)' }, g);
        icon(pg, 'paw-print', 0, 0, 4.2, { opacity: .75 });
      });
      plate(g, 146, name);
      footer(g);
    }
  };

  var uidCounter = 0;
  function drawBookmark(parent, ds, x, y, name) {
    var g = el('g', { transform: 'translate(' + x + ' ' + y + ')' }, parent);
    SCENES[ds.id](g, ds, name, 'u' + (uidCounter++));
    return g;
  }

  // ---------- fitting text ----------
  function fitText(svg) {
    svg.querySelectorAll('.bm-fit').forEach(function (t) {
      var maxW = parseFloat(t.getAttribute('data-maxw'));
      var size = parseFloat(t.getAttribute('data-size') || t.getAttribute('font-size'));
      t.setAttribute('data-size', size);
      t.setAttribute('font-size', size);
      var w = t.getComputedTextLength();
      if (w > maxW) t.setAttribute('font-size', (size * maxW / w).toFixed(2));
    });
    var maxW = BW - 19, MAX = 5.6, MIN1 = 4.2, MIN2 = 2.8;
    svg.querySelectorAll('.bm-name').forEach(function (t) {
      var nm = t.textContent, cy = parseFloat(t.getAttribute('data-cy'));
      t.setAttribute('font-size', MAX);
      var w = t.getComputedTextLength();
      var size = w > maxW ? MAX * maxW / w : MAX;
      var words = nm.split(/\s+/);
      if (size >= MIN1 || words.length < 2) {
        size = Math.max(MIN2, size);
        t.setAttribute('font-size', size.toFixed(2));
        t.setAttribute('y', (cy + size * 0.34).toFixed(2));
        return;
      }
      var best = 1, bestDiff = Infinity;
      for (var k = 1; k < words.length; k++) {
        var d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length);
        if (d < bestDiff) { bestDiff = d; best = k; }
      }
      t.textContent = '';
      var s1 = el('tspan', { x: BW / 2 }, t); s1.textContent = words.slice(0, best).join(' ');
      var s2 = el('tspan', { x: BW / 2 }, t); s2.textContent = words.slice(best).join(' ');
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

  // ---------- page wiring ----------
  var form = document.getElementById('bm-form');
  var catalog = document.getElementById('bm-catalog');
  var countEl = document.getElementById('bm-count');
  var limitEl = document.getElementById('bm-limit');
  var namesBox = document.getElementById('bm-names');
  var sheetBox = document.getElementById('sheet');
  var printBtn = document.getElementById('bm-print');
  var pageStyle = document.createElement('style');
  document.head.appendChild(pageStyle);

  var selected = [];          // design ids, in the order chosen
  var slotNames = {};         // per-design names when "different names" is on

  function byId(id) { for (var i = 0; i < DESIGNS.length; i++) if (DESIGNS[i].id === id) return DESIGNS[i]; }
  function nameFor(id) {
    return form.different.checked ? (slotNames[id] != null ? slotNames[id] : form.name.value).trim() : form.name.value.trim();
  }

  function buildCatalog() {
    DESIGNS.forEach(function (ds) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bm-item';
      b.setAttribute('aria-pressed', 'false');
      b.dataset.id = ds.id;
      b.appendChild(el('svg', { viewBox: '0 0 ' + BW + ' ' + BH, 'aria-hidden': 'true', focusable: 'false' }));
      var lab = document.createElement('span'); lab.className = 'bm-label'; lab.textContent = ds.label; b.appendChild(lab);
      var ord = document.createElement('span'); ord.className = 'bm-order'; ord.setAttribute('aria-hidden', 'true'); b.appendChild(ord);
      b.addEventListener('click', function () { toggle(ds.id); });
      catalog.appendChild(b);
    });
  }

  function drawCatalog() {
    catalog.querySelectorAll('.bm-item').forEach(function (b) {
      var id = b.dataset.id, svg = b.querySelector('svg');
      svg.innerHTML = '';
      drawBookmark(svg, byId(id), 0, 0, nameFor(id));
      fitText(svg);
      var pos = selected.indexOf(id);
      b.setAttribute('aria-pressed', pos >= 0 ? 'true' : 'false');
      b.querySelector('.bm-order').textContent = pos >= 0 ? String(pos + 1) : '';
    });
  }

  function toggle(id) {
    var pos = selected.indexOf(id);
    if (pos >= 0) selected.splice(pos, 1);
    else if (selected.length < MAXSEL) selected.push(id);
    else { limitEl.hidden = false; return; }
    limitEl.hidden = true;
    update();
  }

  function buildNameFields() {
    namesBox.innerHTML = '';
    if (!selected.length) {
      var p = document.createElement('p'); p.className = 'bm-count'; p.textContent = 'Choose bookmarks first.'; namesBox.appendChild(p);
      return;
    }
    selected.forEach(function (id) {
      var lab = document.createElement('label');
      lab.textContent = byId(id).label;
      var inp = document.createElement('input');
      inp.type = 'text'; inp.maxLength = 40;
      if (slotNames[id] == null) slotNames[id] = form.name.value;
      inp.value = slotNames[id];
      inp.addEventListener('input', function () { slotNames[id] = inp.value; drawCatalog(); renderSheet(); });
      lab.appendChild(inp);
      namesBox.appendChild(lab);
    });
  }

  function renderSheet() {
    var paper = form.paper.value;
    var P = PAPER[paper], W = P[0], H = P[1];
    var n = Math.max(1, selected.length);
    var bx = (W - BW * n) / 2, by = (H - BH) / 2;
    var svg = el('svg', { xmlns: NS, viewBox: '0 0 ' + W + ' ' + H, width: W + 'mm', height: H + 'mm', role: 'img',
      'aria-label': 'Sheet with ' + selected.length + ' bookmarks' });
    el('rect', { x: 0, y: 0, width: W, height: H, fill: '#ffffff' }, svg);
    if (!selected.length) {
      text(svg, W / 2, H / 2, 'Choose up to four bookmarks above', { 'font-family': 'EB Garamond, serif', 'font-style': 'italic', 'font-size': 6, fill: '#9c8a6e' });
    } else {
      selected.forEach(function (id, i) { drawBookmark(svg, byId(id), bx + i * BW, by, nameFor(id)); });
      for (var c = 0; c <= selected.length; c++) {
        var x = bx + c * BW;
        el('line', { x1: x, y1: by - 12, x2: x, y2: by - 3, stroke: '#000', 'stroke-width': .2 }, svg);
        el('line', { x1: x, y1: by + BH + 3, x2: x, y2: by + BH + 12, stroke: '#000', 'stroke-width': .2 }, svg);
      }
      text(svg, W / 2, by + BH + 20, 'Cut along the dark edges and between the marks. Each bookmark: 50 × 200 mm. hero.jimemm.com',
        { 'font-family': 'EB Garamond, serif', 'font-size': 3, fill: '#777' });
    }
    sheetBox.innerHTML = '';
    sheetBox.appendChild(svg);
    fitText(svg);
    pageStyle.textContent = '@page { size: ' + (paper === 'A4' ? 'A4' : 'letter') + ' portrait; margin: 0; }' +
      '@media print { .sheet svg { width: ' + W + 'mm !important; height: ' + H + 'mm !important; } }';
    printBtn.disabled = !selected.length;
  }

  function update() {
    countEl.textContent = selected.length + ' of ' + MAXSEL + ' chosen';
    namesBox.hidden = !form.different.checked;
    if (form.different.checked) buildNameFields();
    drawCatalog();
    renderSheet();
  }

  buildDefs();
  buildCatalog();
  form.name.addEventListener('input', update);
  form.addEventListener('change', function (e) {
    if (e.target.name === 'different' && !e.target.checked) slotNames = {};
    if (e.target.name === 'different' || e.target.name === 'paper') update();
  });

  var fontsReady = document.fonts && document.fonts.load ? Promise.all([
    document.fonts.load('italic 10px "IM Fell English"'),
    document.fonts.load('10px "IM Fell English"'),
    document.fonts.load('10px "IM Fell English SC"'),
    document.fonts.load('italic 10px "EB Garamond"'),
    document.fonts.load('10px "EB Garamond"')
  ]).catch(function () {}) : Promise.resolve();

  printBtn.addEventListener('click', function () {
    fontsReady.then(function () { renderSheet(); window.print(); });
  });

  update();
  fontsReady.then(update);
})();
