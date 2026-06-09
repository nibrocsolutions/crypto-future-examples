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

/* Live price tickers via CoinGecko (free, no API key) */
const COINS = {
  xrp: { id: 'ripple', decimals: 4 },
  flare: { id: 'flare-networks', decimals: 5 },
  hbar: { id: 'hedera-hashgraph', decimals: 5 },
};

const REFRESH_MS = 60_000;
let lastFetch = 0;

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

function setTickerState(coin, { price, change }) {
  const el = document.querySelector(`.ticker-item[data-coin="${coin}"]`);
  if (!el) return;

  const priceEl = el.querySelector('.ticker-price');
  const changeEl = el.querySelector('.ticker-change');

  priceEl.textContent = formatPrice(price, COINS[coin].decimals);
  changeEl.textContent = formatChange(change);
  changeEl.classList.remove('up', 'down');
  changeEl.classList.add(change >= 0 ? 'up' : 'down');
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 600);
}

function setTickerError(msg) {
  const updated = document.getElementById('ticker-updated');
  if (updated) updated.textContent = msg;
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

  lastFetch = Date.now();
  updateTimestamp();
}

function updateTimestamp() {
  const el = document.getElementById('ticker-updated');
  if (!el || !lastFetch) return;

  const secs = Math.floor((Date.now() - lastFetch) / 1000);
  el.textContent = secs < 5 ? 'Just updated' : `Updated ${secs}s ago`;
}

async function initTickers() {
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

  setInterval(fetchTickers, REFRESH_MS);
  setInterval(updateTimestamp, 1000);
}

initTickers();
