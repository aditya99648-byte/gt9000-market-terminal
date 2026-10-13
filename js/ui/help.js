/* ==========================================================================
   GT-9000 · ui/help.js
   Full-screen reference: keyboard map, command list, panel switches and badge
   progress. Opened with ? or the HELP button, closed with Esc.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;

  var KEYS = [
    ['` or /', 'open the operator prompt'],
    ['?', 'open or close this reference'],
    ['T', 'cycle the phosphor palette'],
    ['L', 'toggle live and demo feeds'],
    ['Esc', 'close the prompt or this panel'],
    ['Tab', 'complete a command'],
    ['↑ ↓', 'walk through command history'],
    ['drag header', 'move a panel'],
    ['double-click header', 'collapse a panel'],
    ['drag corner', 'resize a panel'],
    ['hold Alt', 'ignore the 8px snap grid']
  ];

  function render(focus) {
    var el = U.$('#help');
    if (!el) return;
    var cmds = Object.keys(GT.commands.table).map(function (name) {
      var c = GT.commands.table[name];
      return '<div><kbd>' + U.esc(name) + '</kbd><span>' + U.esc(c.help) +
             (c.args ? ' — <em>' + U.esc(c.args) + '</em>' : '') + '</span></div>';
    }).join('');

    var keys = KEYS.map(function (k) {
      return '<div><kbd>' + U.esc(k[0]) + '</kbd><span>' + U.esc(k[1]) + '</span></div>';
    }).join('');

    var panels = GT.panels.ids().map(function (id) {
      var on = GT.layout.isVisible(id);
      var label = (document.querySelector('#' + id + ' .title') || {}).textContent || id;
      return '<button class="abtn' + (on ? ' on' : '') + '" data-panel="' + id + '" type="button">' +
             U.esc(label.replace(/^◈\s*/, '')) + '</button>';
    }).join(' ');

    var p = GT.badges.progress();
    var bl = Object.keys(GT.badges.table).map(function (id) {
      var got = GT.badges.has(id);
      return '<div class="bdg' + (got ? ' got' : '') + '">' + (got ? '▣ ' : '▢ ') +
             U.esc(GT.badges.table[id]) + '</div>';
    }).join('');

    el.innerHTML =
      '<div class="help-card">' +
      '<h1>GT-9000 reference</h1>' +
      '<h2>Keyboard</h2><div class="help-grid">' + keys + '</div>' +
      '<h2>Commands</h2><div class="help-grid">' + cmds + '</div>' +
      '<h2>Panels — click to show or hide</h2><div class="aform-row" id="helpPanels">' + panels + '</div>' +
      '<h2>Achievements ' + p.count + ' of ' + p.total + '</h2><div class="bdg-list">' + bl + '</div>' +
      '<button class="abtn help-close" id="helpClose" type="button">Close</button>' +
      '</div>';

    var close = U.$('#helpClose');
    if (close) close.addEventListener('click', hide);
    var row = U.$('#helpPanels');
    if (row) row.addEventListener('click', function (e) {
      var b = e.target.closest('[data-panel]');
      if (!b) return;
      var id = b.getAttribute('data-panel');
      GT.layout.setVisible(id, !GT.layout.isVisible(id));
      render();
    });
    if (focus === 'badges') GT.ui.setStatus('Badges ' + p.count + ' of ' + p.total + ' unlocked');
  }

  function show(focus) {
    render(focus);
    var el = U.$('#help');
    if (el) el.classList.add('open');
  }
  function hide() {
    var el = U.$('#help');
    if (el) el.classList.remove('open');
  }
  function toggle() {
    var el = U.$('#help');
    if (el && el.classList.contains('open')) hide(); else show();
  }

  function init() {
    var btn = U.$('#btnHelp');
    if (btn) btn.addEventListener('click', toggle);
    var el = U.$('#help');
    if (el) el.addEventListener('click', function (e) { if (e.target === el) hide(); });
  }

  GT.help = { init: init, open: show, close: hide, toggle: toggle };
}(window.GT));
