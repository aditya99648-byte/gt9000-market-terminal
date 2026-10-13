/* ==========================================================================
   GT-9000 · core/audio.js
   Synthesised alert tones via WebAudio — no sound files, so the bundle stays
   asset-free and works offline. Off by default; toggled from the top bar.
   ========================================================================== */
(function (GT) {
  'use strict';

  var ctx = null;
  var prefs = GT.store.get(GT.store.KEYS.prefs, {}) || {};
  var enabled = !!prefs.sound;

  function ensureCtx() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch (e) { ctx = null; }
    return ctx;
  }

  function tone(freq, ms, type, gainPeak) {
    if (!enabled) return;
    var c = ensureCtx();
    if (!c) return;
    try {
      if (c.state === 'suspended') c.resume();
      var osc = c.createOscillator(), g = c.createGain();
      osc.type = type || 'square';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(gainPeak || 0.05, c.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + ms / 1000);
      osc.connect(g); g.connect(c.destination);
      osc.start(); osc.stop(c.currentTime + ms / 1000 + 0.02);
    } catch (e) {}
  }

  var cues = {
    alert: function () { tone(880, 120); setTimeout(function () { tone(1320, 160); }, 130); },
    badge: function () { tone(660, 90, 'triangle'); setTimeout(function () { tone(990, 140, 'triangle'); }, 95); },
    click: function () { tone(420, 40, 'square', 0.03); },
    error: function () { tone(180, 220, 'sawtooth', 0.04); }
  };

  function setEnabled(on) {
    enabled = !!on;
    prefs = GT.store.get(GT.store.KEYS.prefs, {}) || {};
    prefs.sound = enabled;
    GT.store.set(GT.store.KEYS.prefs, prefs);
    if (enabled) cues.click();
    return enabled;
  }

  GT.audio = {
    cue: function (name) { if (cues[name]) cues[name](); },
    setEnabled: setEnabled,
    toggle: function () { return setEnabled(!enabled); },
    isEnabled: function () { return enabled; }
  };
}(window.GT));
