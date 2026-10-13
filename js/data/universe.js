/* ==========================================================================
   GT-9000 · data/universe.js
   The instrument table. One row per symbol:
     s      ticker shown everywhere in the UI
     n      full name (tooltips, news copy)
     sec    sector key — see SECTORS below; decides which panel adopts it
     base   starting price for the seeded demo walk
     vol    per-step volatility of that walk
     stooq  code for the live CSV adapter, or null if no free feed exists
   Add a row here and the symbol appears on the tape, in the chart picker,
   in alerts and in the portfolio with no other edits.
   ========================================================================== */
(function (GT) {
  'use strict';

  GT.SECTORS = {
    idx: 'INDICES', ai: 'AI / SEMICONDUCTORS', nrg: 'ENERGY', fin: 'FINANCIALS',
    met: 'METALS', fx: 'FX', cry: 'CRYPTO', w: 'CUSTOM'
  };

  GT.UNIVERSE = [
    { s: 'SPX',  n: 'S&P 500',      sec: 'idx', base: 6412,   vol: 0.008, stooq: '^spx'   },
    { s: 'NDX',  n: 'NASDAQ 100',   sec: 'idx', base: 23850,  vol: 0.010, stooq: '^ndq'   },
    { s: 'DJI',  n: 'DOW JONES',    sec: 'idx', base: 44210,  vol: 0.007, stooq: '^dji'   },
    { s: 'FTSE', n: 'FTSE 100',     sec: 'idx', base: 8412,   vol: 0.007, stooq: '^ftse'  },
    { s: 'DAX',  n: 'DAX 40',       sec: 'idx', base: 22850,  vol: 0.009, stooq: '^gdaxi' },
    { s: 'N225', n: 'NIKKEI 225',   sec: 'idx', base: 39200,  vol: 0.010, stooq: '^n225'  },
    { s: 'HSI',  n: 'HANG SENG',    sec: 'idx', base: 19800,  vol: 0.012, stooq: '^hsi'   },
    { s: 'VIX',  n: 'VIX',          sec: 'idx', base: 16.4,   vol: 0.045, stooq: '^vix'   },

    { s: 'AAPL', n: 'APPLE',        sec: 'ai',  base: 244.8,  vol: 0.016, stooq: 'aapl.us' },
    { s: 'NVDA', n: 'NVIDIA',       sec: 'ai',  base: 178.4,  vol: 0.024, stooq: 'nvda.us' },
    { s: 'MSFT', n: 'MICROSOFT',    sec: 'ai',  base: 512.6,  vol: 0.014, stooq: 'msft.us' },
    { s: 'GOOGL',n: 'ALPHABET',     sec: 'ai',  base: 246.8,  vol: 0.015, stooq: 'googl.us'},
    { s: 'META', n: 'META',         sec: 'ai',  base: 742.3,  vol: 0.018, stooq: 'meta.us' },
    { s: 'AMD',  n: 'AMD',          sec: 'ai',  base: 168.2,  vol: 0.026, stooq: 'amd.us'  },
    { s: 'TSM',  n: 'TSMC',         sec: 'ai',  base: 198.5,  vol: 0.020, stooq: 'tsm.us'  },
    { s: 'AVGO', n: 'BROADCOM',     sec: 'ai',  base: 328.4,  vol: 0.019, stooq: 'avgo.us' },
    { s: 'AMZN', n: 'AMAZON',       sec: 'ai',  base: 232.7,  vol: 0.015, stooq: 'amzn.us' },
    { s: 'TSLA', n: 'TESLA',        sec: 'ai',  base: 342.5,  vol: 0.030, stooq: 'tsla.us' },

    { s: 'XOM',  n: 'EXXON MOBIL',  sec: 'nrg', base: 118.6,  vol: 0.013, stooq: 'xom.us'  },
    { s: 'CVX',  n: 'CHEVRON',      sec: 'nrg', base: 158.2,  vol: 0.013, stooq: 'cvx.us'  },
    { s: 'COP',  n: 'CONOCOPHILLIPS',sec:'nrg', base: 102.8,  vol: 0.016, stooq: 'cop.us'  },
    { s: 'SLB',  n: 'SCHLUMBERGER', sec: 'nrg', base: 38.4,   vol: 0.019, stooq: 'slb.us'  },
    { s: 'BP',   n: 'BP',           sec: 'nrg', base: 38.9,   vol: 0.015, stooq: 'bp.us'   },
    { s: 'SHEL', n: 'SHELL',        sec: 'nrg', base: 72.6,   vol: 0.012, stooq: 'shel.us' },
    { s: 'EOG',  n: 'EOG RESOURCES',sec: 'nrg', base: 128.3,  vol: 0.017, stooq: 'eog.us'  },
    { s: 'OXY',  n: 'OCCIDENTAL',   sec: 'nrg', base: 44.1,   vol: 0.020, stooq: 'oxy.us'  },

    { s: 'JPM',  n: 'JPMORGAN',     sec: 'fin', base: 292.4,  vol: 0.012, stooq: 'jpm.us'  },
    { s: 'GS',   n: 'GOLDMAN SACHS',sec: 'fin', base: 632.8,  vol: 0.014, stooq: 'gs.us'   },
    { s: 'MS',   n: 'MORGAN STANLEY',sec:'fin', base: 128.6,  vol: 0.014, stooq: 'ms.us'   },
    { s: 'BAC',  n: 'BANK OF AMERICA',sec:'fin',base: 46.3,   vol: 0.014, stooq: 'bac.us'  },
    { s: 'WFC',  n: 'WELLS FARGO',  sec: 'fin', base: 82.4,   vol: 0.013, stooq: 'wfc.us'  },
    { s: 'V',    n: 'VISA',         sec: 'fin', base: 352.5,  vol: 0.010, stooq: 'v.us'    },
    { s: 'MA',   n: 'MASTERCARD',   sec: 'fin', base: 532.7,  vol: 0.010, stooq: 'ma.us'   },
    { s: 'SCHW', n: 'CHARLES SCHWAB',sec:'fin', base: 82.9,   vol: 0.015, stooq: 'schw.us' },

    { s: 'XAU',  n: 'GOLD',         sec: 'met', base: 3485.0, vol: 0.006, stooq: null },
    { s: 'XAG',  n: 'SILVER',       sec: 'met', base: 41.25,  vol: 0.010, stooq: null },
    { s: 'XPT',  n: 'PLATINUM',     sec: 'met', base: 1582.0, vol: 0.008, stooq: null },
    { s: 'XPD',  n: 'PALLADIUM',    sec: 'met', base: 1084.0, vol: 0.011, stooq: null },
    { s: 'HG',   n: 'COPPER',       sec: 'met', base: 4.62,   vol: 0.012, stooq: null },

    { s: 'EURUSD', n: 'EURO / DOLLAR',  sec: 'fx', base: 1.1685, vol: 0.003, stooq: 'eurusd' },
    { s: 'GBPUSD', n: 'POUND / DOLLAR', sec: 'fx', base: 1.3540, vol: 0.003, stooq: 'gbpusd' },
    { s: 'USDJPY', n: 'DOLLAR / YEN',   sec: 'fx', base: 147.20, vol: 0.004, stooq: 'usdjpy' },
    { s: 'AUDUSD', n: 'AUSSIE / DOLLAR',sec: 'fx', base: 0.6680, vol: 0.004, stooq: 'audusd' },
    { s: 'USDCAD', n: 'DOLLAR / LOONIE',sec: 'fx', base: 1.3620, vol: 0.003, stooq: 'usdcad' },
    { s: 'USDCHF', n: 'DOLLAR / FRANC', sec: 'fx', base: 0.7980, vol: 0.003, stooq: 'usdchf' },
    { s: 'NZDUSD', n: 'KIWI / DOLLAR',  sec: 'fx', base: 0.6120, vol: 0.004, stooq: 'nzdusd' },
    { s: 'EURJPY', n: 'EURO / YEN',     sec: 'fx', base: 171.90, vol: 0.004, stooq: 'eurjpy' },

    { s: 'BTC',  n: 'BITCOIN',      sec: 'cry', base: 118500, vol: 0.018, stooq: 'btcusd' },
    { s: 'ETH',  n: 'ETHEREUM',     sec: 'cry', base: 4620,   vol: 0.022, stooq: 'ethusd' },
    { s: 'SOL',  n: 'SOLANA',       sec: 'cry', base: 232,    vol: 0.028, stooq: 'solusd' },
    { s: 'XRP',  n: 'RIPPLE',       sec: 'cry', base: 2.85,   vol: 0.030, stooq: 'xrpusd' },
    { s: 'BNB',  n: 'BNB',          sec: 'cry', base: 860,    vol: 0.020, stooq: 'bnbusd' },
    { s: 'DOGE', n: 'DOGECOIN',     sec: 'cry', base: 0.3220, vol: 0.035, stooq: 'dogeusd' }
  ];
}(window.GT));
