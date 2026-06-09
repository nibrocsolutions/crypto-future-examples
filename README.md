# Crypto Future Examples

A static web guide explaining real-world future use cases for **XRP**, **Flare**, and **Hedera (HBAR)** — and how they can work together.

No Node.js, npm, or build step required.

## Run it

**Easiest — open in your browser:**

```bash
open index.html
```

**Or use Python's built-in server (pre-installed on macOS):**

```bash
python3 -m http.server 8080
```

Then visit [http://localhost:8080](http://localhost:8080)

## Live tickers & trends

The header bar shows live USD prices (CoinGecko). The **Trends** section includes interactive price charts with **1Y, 3Y, 5Y**, and all-available time ranges, plus multi-year return stats. Chart data from Yahoo Finance; `data/trends.json` is the offline fallback.

## What's inside

| Section | Topics |
|---------|--------|
| **XRP** | Cross-border B2B payments, remittances, tokenized deposits, CBDC bridges |
| **Flare** | F-Assets (FXRP), decentralized oracles, State Connector, DeFi collateral |
| **HBAR** | Supply chain provenance, carbon credits, tokenized real estate, audit trails |
| **Together** | End-to-end trade finance scenario combining all three networks |

## Project structure

```
index.html      # Main page
css/styles.css  # Styling
js/main.js      # Prices, trends, nav
js/charts.js    # Canvas price charts
data/trends.json
favicon.svg
```

## Other ways to host (no Node)

- **GitHub Pages** — push to GitHub, enable Pages on the repo
- **Cloudflare Pages** — connect repo, no build command needed
- **VS Code Live Server** — right-click `index.html` → "Open with Live Server"

## Why static HTML instead of Node/React?

| Approach | Pros |
|----------|------|
| **Static HTML** (this project) | Zero install, works offline, edit and refresh |
| **Python `http.server`** | One command, already on most Macs |
| **PHP built-in server** | `php -S localhost:8080` if PHP is installed |
| **GitHub Pages** | Free hosting, auto-deploys from git |

Node-based stacks (Vite, React, Next.js) are great for large apps but overkill for a content site like this.
