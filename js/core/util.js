/* ==========================================================================
   GT-9000 · core/util.js
   Namespace root plus the small helpers every other module leans on.
   Loaded first; defines window.GT.
   ========================================================================== */
window.GT = window.GT || {};

(function (GT) {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  /* Deterministic PRNG — same symbol always seeds the same history. */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* Price formatting scales with magnitude so FX keeps its pips and
     indices do not print meaningless decimals. */
  function fmtPx(p) {
    if (!isFinite(p)) return '--';
    var a = Math.abs(p);
    if (a >= 10000) return p.toFixed(0);
    if (a >= 1000) return p.toFixed(1);
    if (a >= 10) return p.toFixed(2);
    return p.toFixed(4);
  }
  function fmtPct(p) { return (p >= 0 ? '+' : '') + p.toFixed(2) + '%'; }
  function fmtMoney(v) {
    var sign = v < 0 ? '-' : '';
    var a = Math.abs(v);
    if (a >= 1e9) return sign + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return sign + (a / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return sign + (a / 1e3).toFixed(1) + 'K';
    return sign + a.toFixed(2);
  }
  function cls(p) { return p > 0 ? 'up' : (p < 0 ? 'dn' : 'fl'); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  /* Symbols become DOM ids, so strip anything that would break a selector. */
  function safeId(s) { return String(s).replace(/[^A-Za-z0-9_-]/g, '_'); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function cssVar(name, fallback) {
    var v = getComputedStyle(document.body).getPropertyValue(name).trim();
    return v || fallback;
  }
  /* Simple moving average; leading entries are null so index alignment holds. */
  function sma(data, n) {
    var out = [], sum = 0;
    for (var i = 0; i < data.length; i++) {
      sum += data[i];
      if (i >= n) sum -= data[i - n];
      out.push(i >= n - 1 ? sum / n : null);
    }
    return out;
  }

  GT.util = {
    $: $, $$: $$, mulberry32: mulberry32, hashStr: hashStr,
    fmtPx: fmtPx, fmtPct: fmtPct, fmtMoney: fmtMoney, cls: cls, esc: esc,
    safeId: safeId, clamp: clamp, pad2: pad2, cssVar: cssVar, sma: sma
  };
}(window.GT));
