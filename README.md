# Crypto Future Examples

A static web guide explaining real-world future use cases for **XRP**, **Flare**, and **Hedera (HBAR)** — plus related assets (**RLUSD**, **SGB**, **XLM**, **XDC**, **QNT**) — and how they can work together. Content refreshed December 2026.

## Run it

```bash
python3 -m http.server 8080
```

Then visit [http://localhost:8080](http://localhost:8080)

## Live tickers & trends

The header bar shows live USD prices (CoinGecko). The **Trends** section includes interactive price charts with **1Y, 3Y, 5Y**, and all-available time ranges, plus multi-year return stats. Chart data from Yahoo Finance; `data/trends.json` is the offline fallback.

## What's inside

| Section | Topics |
|---------|--------|
| **XRP** | ODL payments, remittances, RLUSD / Mastercard pilots, tokenized Treasuries |
| **Flare** | FXRP mainnet, FDC, FTSO, FAssets v1.3, Songbird canary testing |
| **HBAR** | Supply chain, DOVU carbon, Guardian ESG, industrial guarantees of origin |
| **Related** | RLUSD, SGB, Stellar (XLM), XDC, Quant (QNT) |
| **Together** | Multi-rail trade finance scenario with settlement + escrow + audit |

## Project structure

```
index.html      # Main page
css/styles.css  # Styling
js/main.js      # Prices, trends, nav
js/charts.js    # Canvas price charts
data/trends.json
favicon.svg
```
