const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('.site-nav');

if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

/* Live prices + trend section */
const COINS = {
  xrp: { id: 'ripple', yahoo: 'XRP-USD', decimals: 4, label: 'XRP' },
  flare: { id: 'flare-networks', yahoo: 'FLR-USD', decimals: 5, label: 'FLR' },
  hbar: { id: 'hedera-hashgraph', yahoo: 'HBAR-USD', decimals: 5, label: 'HBAR' },
  xlm: { id: 'stellar', yahoo: 'XLM-USD', decimals: 4, label: 'XLM' },
  xdc: { id: 'xdce-crowd-sale', yahoo: 'XDC-USD', decimals: 5, label: 'XDC' },
  qnt: { id: 'quant-network', yahoo: 'QNT-USD', decimals: 2, label: 'QNT' },
  sgb: { id: 'songbird', yahoo: null, decimals: 6, label: 'SGB' },
};

const TREND_PERIODS = [
  { key: '1y', days: 365 },
  { key: '3y', days: 1095 },
  { key: '5y', days: 1825 },
];

const PRICE_REFRESH_MS = 60_000;
const TREND_REFRESH_MS = 30 * 60_000;
const DAY_SEC = 86400;

let lastPriceFetch = 0;
const currentPrices = {};
const pastPrices = {};
const chartHistories = {};
const liveChanges = {};

function formatPrice(value, decimals) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

function formatChange(pct) {
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

function pctChange(current, past) {
  if (!past || past <= 0 || current == null) return null;
  return ((current - past) / past) * 100;
}

function setChangeClass(el, pct) {
  if (!el) return;
  el.classList.remove('up', 'down');
  if (pct == null) return;
  el.classList.add(pct >= 0 ? 'up' : 'down');
}

function setTickerState(coin, { price, change }) {
  const el = document.querySelector(`.ticker-item[data-coin="${coin}"]`);
  if (!el) return;

  currentPrices[coin] = price;
  liveChanges[coin] = change;

  const priceEl = el.querySelector('.ticker-price');
  const changeEl = el.querySelector('.ticker-change');

  priceEl.textContent = formatPrice(price, COINS[coin].decimals);
  changeEl.textContent = formatChange(change);
  setChangeClass(changeEl, change);
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 600);

  updateTrendsForCoin(coin);
  updateChartCardHeader(coin);
  refreshCharts();
}

function setSectionTrend(coin, period, pct) {
  const card = document.querySelector(`.chart-card[data-coin="${coin}"]`);
  if (!card) return;

  const el = card.querySelector(`.chart-stat-val[data-period="${period}"]`);
  if (!el) return;

  if (pct === null) {
    el.textContent = '—';
    el.classList.remove('up', 'down');
    el.title = 'Insufficient history';
    return;
  }

  el.textContent = formatChange(pct);
  setChangeClass(el, pct);
  el.title = `${period.toUpperCase()} return vs. ${period.replace('y', ' year')} ago`;
}

function updateTrendsForCoin(coin) {
  const current = currentPrices[coin];
  const past = pastPrices[coin];
  if (!past) return;

  for (const { key } of TREND_PERIODS) {
    setSectionTrend(coin, key, pctChange(current, past[key]));
  }
}

function updateChartCardHeader(coin) {
  const card = document.querySelector(`.chart-card[data-coin="${coin}"]`);
  const price = currentPrices[coin];
  if (!card || price == null) return;

  const priceEl = card.querySelector('.chart-live-price');
  const changeEl = card.querySelector('.chart-live-change');
  const change = liveChanges[coin] ?? 0;

  priceEl.textContent = formatPrice(price, COINS[coin].decimals);
  changeEl.textContent = formatChange(change);
  setChangeClass(changeEl, change);
}

function setTickerError(msg) {
  const updated = document.getElementById('ticker-updated');
  if (updated) updated.textContent = msg;
}

function updateTimestamp() {
  const el = document.getElementById('ticker-updated');
  if (!el || !lastPriceFetch) return;

  const secs = Math.floor((Date.now() - lastPriceFetch) / 1000);
  el.textContent = secs < 5 ? 'Just updated' : `Updated ${secs}s ago`;
}

async function fetchTickers() {
  const ids = Object.values(COINS).map((c) => c.id).join(',');
  const url =
    `https://api.coingecko.com/api/v3/simple/price` +
    `?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`API ${res.status}`);

  const data = await res.json();

  for (const [coin, meta] of Object.entries(COINS)) {
    const entry = data[meta.id];
    if (!entry) continue;
    setTickerState(coin, {
      price: entry.usd,
      change: entry.usd_24h_change ?? 0,
    });
  }

  lastPriceFetch = Date.now();
  updateTimestamp();
}

function priceAtDaysAgo(timestamps, closes, daysAgo) {
  if (!timestamps.length) return null;

  const target = timestamps[timestamps.length - 1] - daysAgo * DAY_SEC;
  const oldest = timestamps[0];

  if (target < oldest - 14 * DAY_SEC) return null;

  let bestIdx = 0;
  let bestDiff = Infinity;

  for (let i = 0; i < timestamps.length; i++) {
    if (closes[i] == null) continue;
    const diff = Math.abs(timestamps[i] - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }

  if (bestDiff > 21 * DAY_SEC) return null;

  return closes[bestIdx];
}

function toHistoryPoints(timestamps, closes, livePrice) {
  const pts = [];
  for (let i = 0; i < timestamps.length; i++) {
    if (closes[i] != null) pts.push([timestamps[i], closes[i]]);
  }
  if (livePrice != null && pts.length) {
    pts[pts.length - 1][1] = livePrice;
  }
  return pts;
}

async function fetchYahooHistory(yahooSymbol) {
  if (!yahooSymbol) throw new Error('No Yahoo symbol');

  const url =
    `https://query1.finance.yahoo.com/v8/finance/chart/${yahooSymbol}` +
    `?interval=1d&range=5y`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Yahoo ${res.status}`);

  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error('No chart data');

  return {
    timestamps: result.timestamp ?? [],
    closes: result.indicators?.quote?.[0]?.close ?? [],
  };
}

function applyHistory(coin, points) {
  chartHistories[coin] = points;
  window._chartHistories = chartHistories;
}

function applyPastPrices(coin, past) {
  pastPrices[coin] = past;
  updateTrendsForCoin(coin);
}

function refreshCharts() {
  if (!window.CryptoCharts) return;
  window._chartCoinMeta = COINS;
  CryptoCharts.renderAll(chartHistories, COINS);
}

async function loadTrendsFallback() {
  const res = await fetch('data/trends.json');
  if (!res.ok) throw new Error('trends.json missing');

  const data = await res.json();
  for (const [coin, entry] of Object.entries(data.coins ?? {})) {
    if (entry.past) applyPastPrices(coin, entry.past);
    if (entry.history) applyHistory(coin, entry.history);
  }
}

async function fetchLivePastPrices() {
  for (const [coin, meta] of Object.entries(COINS)) {
    try {
      const { timestamps, closes } = await fetchYahooHistory(meta.yahoo);
      const past = {};
      for (const { key, days } of TREND_PERIODS) {
        past[key] = priceAtDaysAgo(timestamps, closes, days);
      }
      applyPastPrices(coin, past);
      applyHistory(coin, toHistoryPoints(timestamps, closes, currentPrices[coin]));
    } catch {
      /* keep fallback values */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  refreshCharts();
}

async function initTickers() {
  await loadTrendsFallback().catch(() => {});

  if (window.CryptoCharts) {
    CryptoCharts.initPeriodNav(refreshCharts);
    refreshCharts();
  }

  try {
    await fetchTickers();
  } catch {
    setTickerError('Prices unavailable — use a local server');
    document.querySelectorAll('.ticker-price').forEach((el) => {
      el.textContent = '—';
    });
    document.querySelectorAll('.ticker-change').forEach((el) => {
      el.textContent = '—';
      el.classList.remove('up', 'down');
    });
    return;
  }

  fetchLivePastPrices();

  setInterval(fetchTickers, PRICE_REFRESH_MS);
  setInterval(fetchLivePastPrices, TREND_REFRESH_MS);
  setInterval(updateTimestamp, 1000);
}

initTickers();
