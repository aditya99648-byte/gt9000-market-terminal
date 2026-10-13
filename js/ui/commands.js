/* ==========================================================================
   GT-9000 · ui/commands.js
   The operator prompt. Commands live in one table so `help`, the overlay and
   Tab-completion all read from the same source of truth.
   Prompt: ` or /   ·  history: arrow keys  ·  complete: Tab  ·  close: Esc
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var K = GT.store.KEYS;
  var history = GT.store.get(K.history, []) || [];
  var hIndex = -1;

  var CMDS = {
    help:    { args: '',                       help: 'list commands' },
    watch:   { args: 'SYM',                    help: 'add a symbol to the watchlist' },
    unwatch: { args: 'SYM',                    help: 'drop a symbol from the watchlist' },
    alert:   { args: 'SYM above|below PRICE',  help: 'arm a price alert' },
    chart:   { args: 'SYM',                    help: 'load a symbol into the chart' },
    style:   { args: 'line|candle',            help: 'switch the chart style' },
    buy:     { args: 'SYM QTY [PRICE]',        help: 'open or add to a holding' },
    sell:    { args: 'SYM [QTY]',              help: 'reduce or close a holding' },
    theme:   { args: 'green|amber|cyan|red|mono|violet', help: 'switch phosphor palette' },
    crt:     { args: '',                       help: 'toggle the scanline overlay' },
    sound:   { args: '',                       help: 'toggle alert tones' },
    panel:   { args: 'show|hide ID',           help: 'show or hide a panel' },
    demo:    { args: '',                       help: 'attach the offline demo adapter' },
    live:    { args: '',                       help: 'attach the live quote adapter' },
    tile:    { args: '',                       help: 'reset the board to the default grid' },
    badges:  { args: '',                       help: 'show achievement progress' },
    save:    { args: '',                       help: 'download a snapshot of your terminal' },
    load:    { args: '',                       help: 'restore a snapshot from a file' },
    clear:   { args: '',                       help: 'wipe all stored data and reload' },
    time:    { args: '',                       help: 'print the full local date and time' },
    whoami:  { args: '',                       help: 'operator clearance' }
  };
  var NAMES = Object.keys(CMDS);

  var bar, input, ghost;

  function open() {
    if (!bar) return;
    bar.classList.add('open');
    if (input) input.focus();
  }
  function close() {
    if (!bar) return;
    bar.classList.remove('open');
    if (input) input.blur();
    if (ghost) ghost.textContent = '';
  }
  function isOpen() { return bar && bar.classList.contains('open'); }

  function hint() {
    if (!ghost || !input) return;
    var v = input.value.trim();
    if (!v) { ghost.textContent = 'try: help'; return; }
    var head = v.split(/\s+/)[0].toLowerCase();
    if (CMDS[head]) { ghost.textContent = head + ' ' + CMDS[head].args; return; }
    var m = NAMES.filter(function (n) { return n.indexOf(head) === 0; });
    ghost.textContent = m.length ? m.join(' · ') : 'unknown command';
  }

  function complete() {
    if (!input) return;
    var v = input.value.trim();
    if (v.indexOf(' ') > -1) return;
    var m = NAMES.filter(function (n) { return n.indexOf(v.toLowerCase()) === 0; });
    if (m.length === 1) { input.value = m[0] + ' '; hint(); }
    else if (m.length > 1) GT.ui.setStatus(m.join('  '));
  }

  function remember(raw) {
    history.unshift(raw);
    history = history.slice(0, 40);
    GT.store.set(K.history, history);
    hIndex = -1;
  }

  function recall(dir) {
    if (!input || !history.length) return;
    hIndex = U.clamp(hIndex + dir, -1, history.length - 1);
    input.value = hIndex < 0 ? '' : history[hIndex];
    hint();
  }

  /* ---- snapshot export / import ----------------------------------------- */
  function exportSnapshot() {
    try {
      var blob = new Blob([JSON.stringify(GT.store.dump(), null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'gt9000-snapshot.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      GT.badges.unlock('exporter');
      GT.ui.setStatus('Snapshot downloaded as gt9000-snapshot.json');
    } catch (e) {
      GT.ui.flashStatus('This browser blocked the download');
    }
  }
  function importSnapshot() {
    var picker = U.$('#snapFile');
    if (picker) picker.click();
  }
  function readSnapshot(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var obj = JSON.parse(fr.result);
        if (GT.store.load(obj)) { GT.ui.setStatus('Snapshot restored — reloading'); setTimeout(function () { location.reload(); }, 600); }
        else GT.ui.flashStatus('That file is not a GT-9000 snapshot');
      } catch (e) { GT.ui.flashStatus('Could not read that file'); }
    };
    fr.readAsText(file);
  }

  /* ---- dispatch --------------------------------------------------------- */
  function run(raw) {
    var line = (raw || '').trim();
    if (!line) return;
    GT.badges.unlock('cmd');
    remember(line);
    var parts = line.split(/\s+/);
    var c = parts.shift().toLowerCase();

    switch (c) {
      case 'help':
        GT.ui.setStatus(NAMES.join(' · '));
        GT.help.open();
        break;
      case 'watch':   GT.bus.emit('cmd:watch', parts[0]); break;
      case 'unwatch': GT.bus.emit('cmd:unwatch', (parts[0] || '').toUpperCase()); break;
      case 'alert':
        GT.bus.emit('cmd:alert', {
          sym: parts[0], dir: (parts[1] || '').toLowerCase(), px: parseFloat(parts[2])
        });
        break;
      case 'chart':   GT.bus.emit('cmd:chart', (parts[0] || '').toUpperCase()); break;
      case 'style':   GT.bus.emit('cmd:style', (parts[0] || '').toLowerCase()); break;
      case 'buy':
        GT.bus.emit('cmd:buy', { sym: parts[0], qty: parseFloat(parts[1]), px: parseFloat(parts[2]) });
        break;
      case 'sell':
        GT.bus.emit('cmd:sell', { sym: parts[0], qty: parseFloat(parts[1]) });
        break;
      case 'theme':
        if (!GT.theme.set((parts[0] || '').toLowerCase())) {
          GT.ui.flashStatus('Themes: ' + GT.theme.THEMES.join(' · '));
        }
        break;
      case 'crt':   GT.theme.toggleCRT(); GT.ui.setStatus('Scanline overlay toggled'); break;
      case 'sound':
        GT.ui.setStatus('Alert tones ' + (GT.audio.toggle() ? 'on' : 'off'));
        GT.bus.emit('prefs');
        break;
      case 'panel': {
        var act = (parts[0] || '').toLowerCase();
        var id = (parts[1] || '').toLowerCase();
        if (id && id.indexOf('w-') !== 0) id = 'w-' + id;
        if ((act === 'show' || act === 'hide') && document.getElementById(id)) {
          GT.layout.setVisible(id, act === 'show');
          GT.ui.setStatus(id.replace('w-', '') + ' panel ' + (act === 'show' ? 'shown' : 'hidden'));
        } else {
          GT.ui.flashStatus('Usage: panel show|hide ' + GT.panels.ids().map(function (i) { return i.replace('w-', ''); }).join('|'));
        }
        break;
      }
      case 'demo':   GT.feed.setMode('demo'); break;
      case 'live':   GT.feed.setMode('live'); break;
      case 'tile':
      case 'reset':  GT.layout.tile(); break;
      case 'badges': GT.help.open('badges'); break;
      case 'save':
      case 'export': exportSnapshot(); break;
      case 'load':
      case 'import': importSnapshot(); break;
      case 'clear':  GT.store.wipe(); location.reload(); break;
      case 'time':   GT.ui.setStatus(new Date().toString()); break;
      case 'whoami': GT.ui.setStatus('Operator · clearance level 5 · eyes only'); break;
      default:
        GT.audio.cue('error');
        GT.ui.flashStatus('Unknown command: ' + c + ' — type help');
    }
  }

  function init() {
    bar = U.$('#cmdbar');
    input = U.$('#cmdInput');
    ghost = U.$('#cmdGhost');

    if (input) {
      input.addEventListener('input', hint);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { run(input.value); input.value = ''; hint(); }
        else if (e.key === 'Escape') close();
        else if (e.key === 'Tab') { e.preventDefault(); complete(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); recall(1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); recall(-1); }
        e.stopPropagation();
      });
    }
    var btn = U.$('#btnCmd');
    if (btn) btn.addEventListener('click', function () { isOpen() ? close() : open(); });

    var picker = U.$('#snapFile');
    if (picker) picker.addEventListener('change', function () { readSnapshot(picker.files[0]); picker.value = ''; });

    document.addEventListener('keydown', function (e) {
      var ae = document.activeElement;
      var typing = ae && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT' || ae.tagName === 'TEXTAREA');
      if (typing) return;
      if (e.key === '`' || e.key === '~' || e.key === '/') { e.preventDefault(); open(); }
      else if (e.key === '?') { e.preventDefault(); GT.help.toggle(); }
      else if (e.key === 'Escape') { close(); GT.help.close(); }
      else if (e.key === 't' || e.key === 'T') GT.theme.cycle();
      else if (e.key === 'l' || e.key === 'L') GT.feed.setMode(GT.feed.mode() === 'live' ? 'demo' : 'live');
    });
  }

  GT.commands = { init: init, run: run, open: open, close: close, table: CMDS, exportSnapshot: exportSnapshot };
}(window.GT));
