/* ==========================================================================
   GT-9000 · panels/clocks.js
   Local time and open/closed state for five centres, over a 24-hour UTC
   timeline that shades each session and marks the current minute.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;

  /* s/e are session start and end in UTC minutes; a session that wraps
     midnight has e < s and is drawn in two segments. */
  var SESSIONS = [
    { city: 'Sydney',    tz: 'Australia/Sydney', s: 21 * 60,      e: 6 * 60,       col: 'var(--grn)' },
    { city: 'Tokyo',     tz: 'Asia/Tokyo',       s: 0,            e: 9 * 60,       col: 'var(--amber)' },
    { city: 'Frankfurt', tz: 'Europe/Berlin',    s: 7 * 60,       e: 15 * 60 + 30, col: 'var(--cyan)' },
    { city: 'London',    tz: 'Europe/London',    s: 8 * 60,       e: 16 * 60 + 30, col: 'var(--mag)' },
    { city: 'New York',  tz: 'America/New_York', s: 13 * 60 + 30, e: 20 * 60,      col: 'var(--red)' }
  ];

  SESSIONS.forEach(function (s) {
    try {
      s.fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: s.tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
      });
    } catch (e) { s.fmt = null; }
  });

  var utcFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });

  function isOpen(s, utcMinutes) {
    return s.s < s.e ? (utcMinutes >= s.s && utcMinutes < s.e)
                     : (utcMinutes >= s.s || utcMinutes < s.e);
  }

  function drawTimeline() {
    var c = U.$('#sesCanvas');
    var g = GT.charts.prep(c);
    if (!g) return;
    var ctx = g.ctx, barY = 4, barH = 14;
    ctx.fillStyle = 'rgba(' + U.cssVar('--glow', '57,255,106') + ',0.08)';
    ctx.fillRect(0, barY, g.W, barH);

    SESSIONS.forEach(function (s) {
      ctx.fillStyle = s.col.indexOf('var(') === 0
        ? U.cssVar(s.col.slice(4, -1), '#39ff6a') : s.col;
      ctx.globalAlpha = 0.55;
      function seg(a, b) {
        if (b <= a) return;
        ctx.fillRect(a / 1440 * g.W, barY, (b - a) / 1440 * g.W, barH);
      }
      if (s.s < s.e) seg(s.s, s.e); else { seg(s.s, 1440); seg(0, s.e); }
      ctx.globalAlpha = 1;
    });

    var now = new Date();
    var um = now.getUTCHours() * 60 + now.getUTCMinutes() + now.getUTCSeconds() / 60;
    var cx = um / 1440 * g.W;
    ctx.strokeStyle = U.cssVar('--ink', '#eafdec');
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, barY - 2); ctx.lineTo(cx, barY + barH + 10); ctx.stroke();

    ctx.fillStyle = U.cssVar('--mut', '#3f7a4d');
    for (var h = 0; h <= 24; h += 6) {
      ctx.fillText(U.pad2(h), Math.min(g.W - 12, h * 60 / 1440 * g.W), g.H - 2);
    }
  }

  function tick() {
    var now = new Date();
    var um = now.getUTCHours() * 60 + now.getUTCMinutes();
    var uc = U.$('#utcClock');
    if (uc) uc.innerHTML = 'UTC <b>' + utcFmt.format(now) + '</b>';
    SESSIONS.forEach(function (s, i) {
      var open = isOpen(s, um);
      var t = document.getElementById('clk-' + i);
      var b = document.getElementById('ses-' + i);
      if (t && s.fmt) t.textContent = s.fmt.format(now);
      if (b) {
        b.textContent = open ? 'Open' : 'Closed';
        b.className = 'badge ' + (open ? 'open' : 'closed');
      }
    });
    drawTimeline();
  }

  GT.panels.register({
    id: 'w-clocks',

    mount: function () {
      var body = U.$('#clocksBody');
      if (!body) return;
      var h = '';
      SESSIONS.forEach(function (s, i) {
        h += '<div class="crow"><span class="ct">' + s.city + '</span>' +
             '<span id="clk-' + i + '">--:--:--</span>' +
             '<span class="badge closed" id="ses-' + i + '">Closed</span></div>';
      });
      h += '<canvas id="sesCanvas" style="display:block;width:100%;height:44px;margin-top:8px"></canvas>';
      body.innerHTML = h;
      GT.bus.on('theme', drawTimeline);
      setInterval(tick, 1000);
      tick();
    },

    resize: drawTimeline
  });

  GT.sessions = { tick: tick };
}(window.GT));
