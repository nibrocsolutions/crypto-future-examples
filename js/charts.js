/* Canvas price charts — no dependencies */
window.CryptoCharts = (() => {
  const COLORS = {
    xrp: '#00aae4',
    flare: '#e84142',
    hbar: '#8259ef',
    xlm: '#14b8a6',
    xdc: '#f59e0b',
    qnt: '#a855f7',
    sgb: '#fb7185',
  };

  const PERIOD_DAYS = { '1y': 365, '3y': 1095, '5y': 1825, max: null };
  let activePeriod = '1y';

  function filterByPeriod(points, period) {
    if (!points.length) return [];
    if (period === 'max') return points;

    const days = PERIOD_DAYS[period];
    const cutoff = points[points.length - 1][0] - days * 86400;
    return points.filter(([t]) => t >= cutoff);
  }

  function drawChart(canvas, points, color) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, w, h);

    const valid = points.filter(([, c]) => c != null && c > 0);
    if (valid.length < 2) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Insufficient data', w / 2, h / 2);
      return null;
    }

    const prices = valid.map(([, c]) => c);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const pad = (max - min) * 0.08 || max * 0.05;
    const yMin = min - pad;
    const yMax = max + pad;
    const xPad = 8;
    const yPad = 12;
    const chartW = w - xPad * 2;
    const chartH = h - yPad * 2;

    const coords = valid.map(([t, c], i) => ({
      x: xPad + (i / (valid.length - 1)) * chartW,
      y: yPad + chartH - ((c - yMin) / (yMax - yMin)) * chartH,
      price: c,
      time: t,
    }));

    const grad = ctx.createLinearGradient(0, yPad, 0, h - yPad);
    grad.addColorStop(0, color + '55');
    grad.addColorStop(1, color + '05');

    ctx.beginPath();
    ctx.moveTo(coords[0].x, h - yPad);
    coords.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(coords[coords.length - 1].x, h - yPad);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    coords.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    const last = coords[coords.length - 1];
    ctx.beginPath();
    ctx.arc(last.x, last.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#0b0f1a';
    ctx.lineWidth = 2;
    ctx.stroke();

    return { start: coords[0], end: coords[coords.length - 1] };
  }

  function formatShortDate(ts) {
    return new Date(ts * 1000).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
  }

  function formatUsd(value, decimals = 4) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  }

  function renderCard(coin, history, decimals) {
    const card = document.querySelector(`.chart-card[data-coin="${coin}"]`);
    if (!card || !history?.length) return;

    const canvas = card.querySelector('.price-chart');
    const color = COLORS[coin] ?? '#94a3b8';
    const slice = filterByPeriod(history, activePeriod);
    const meta = drawChart(canvas, slice, color);

    const startLabel = card.querySelector('.chart-start-label');
    const endLabel = card.querySelector('.chart-end-label');
    const periodReturn = card.querySelector('.chart-period-return');

    if (!meta) {
      startLabel.textContent = '—';
      endLabel.textContent = '—';
      periodReturn.textContent = '—';
      return;
    }

    const startPrice = meta.start.price;
    const endPrice = meta.end.price;
    const pct = ((endPrice - startPrice) / startPrice) * 100;
    const sign = pct >= 0 ? '+' : '';

    startLabel.textContent = `${formatShortDate(meta.start.time)} · ${formatUsd(startPrice, decimals)}`;
    endLabel.textContent = `${formatShortDate(meta.end.time)} · ${formatUsd(endPrice, decimals)}`;
    periodReturn.textContent = `${sign}${pct.toFixed(2)}%`;
    periodReturn.classList.remove('up', 'down');
    periodReturn.classList.add(pct >= 0 ? 'up' : 'down');
  }

  function renderAll(histories, coinMeta) {
    for (const [coin, points] of Object.entries(histories)) {
      const decimals = coinMeta[coin]?.decimals ?? 4;
      renderCard(coin, points, decimals);
    }
  }

  function setPeriod(period) {
    activePeriod = period;
    document.querySelectorAll('.period-btn').forEach((btn) => {
      const active = btn.dataset.period === period;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function initPeriodNav(onChange) {
    document.querySelectorAll('.period-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        setPeriod(btn.dataset.period);
        onChange();
      });
    });
  }

  window.addEventListener('resize', () => {
    if (window._chartHistories && window._chartCoinMeta) {
      renderAll(window._chartHistories, window._chartCoinMeta);
    }
  });

  return { renderAll, initPeriodNav, setPeriod, filterByPeriod };
})();
