<div align="center">

<img src="docs/assets/ripple-signature.svg" alt="User interacting with AI models, sending length-only estimates to Ripple's Glass, Lamp, and Leaf" width="860" />

# Ripple

**Every AI reply uses something real. Ripple lets anyone see it in three seconds.**

[![Live Demo](https://img.shields.io/badge/Live%20App-ripple--4ij.pages.dev-1677C8?style=for-the-badge)](https://ripple-4ij.pages.dev)
[![CI](https://img.shields.io/badge/CI-Typecheck%20%7C%20Vitest%20%7C%20Playwright%20%7C%20Pytest-2F7D5B?style=for-the-badge)](.github/workflows/ci.yml)
[![Privacy](https://img.shields.io/badge/Privacy-Zero%20Prompt%20Text%20Stored-102B3F?style=for-the-badge)](PRIVACY.md)

</div>

---

## Why Ripple

A student, a nurse, and a developer should all understand the main screen in three seconds without reading a paragraph or knowing what a token is.

| Edge | What the user gets |
| --- | --- |
| **A picture, not a meter** | One **Glass** (water), one **Lamp** (10 W LED minutes), and one **Leaf** (carbon) |
| **Honest ranges** | A solid level for the **likely** value and a faint band above it for the **high** estimate |
| **Plain language** | **Small**, **medium**, and **large** requests instead of token counts or jargon |
| **One useful habit** | A single calm, rule-based suggestion—never guilt, red alarms, or streaks |

### The Vessel Ladder

A typical reply uses under `1 mL` of water, which is invisible in a `250 mL` glass. Ripple scales the vessel automatically and always labels it:

| Likely Total | Vessel | Capacity |
| --- | --- | --- |
| Up to `5 mL` | Teaspoon | `5 mL` |
| Up to `50 mL` | Small cup | `50 mL` |
| Up to `250 mL` | Glass | `250 mL` |
| Up to `1 L` | Bottle | `1000 mL` |
| Above `1 L` | Several bottles | Counted (`×N`) |

---

## System Architecture

```mermaid
flowchart LR
  subgraph Browser["AI Websites (Length Only, Never Text)"]
    A1[ChatGPT / Claude / Gemini / Perplexity / Copilot]
  end

  subgraph Extension["apps/extension (WXT · Manifest V3)"]
    B["@ripple/adapters<br/>MutationObserver + Health Check"]
    C[Background Worker<br/>Zod Validation]
    E[(IndexedDB<br/>Dexie)]
    F[Floating Bead · Popup · Story Dashboard]
  end

  subgraph Core["Shared Packages"]
    S["@ripple/schema<br/>Strict Types"]
    D["@ripple/engine<br/>Range Estimator"]
    G["data/factors/v1.json<br/>Versioned Sources"]
    UI["@ripple/ui<br/>Glass · Lamp · Leaf · Tokens"]
  end

  subgraph Desktop["apps/desktop (Tauri + React)"]
    H[Claude Code & Codex .jsonl Logs]
    I[Log Parser + 127.0.0.1 Listener]
  end

  subgraph Web["apps/web (Unified App)"]
    W[Sidebar App: Today · Week · Extension · Agents · Deploy]
  end

  subgraph Sync["apps/api (Opt-In Only)"]
    J[FastAPI]
    K[(Postgres)]
  end

  A1 --> B --> C --> D --> E --> F
  G --> D
  S --> C
  S --> D
  UI --> F
  UI --> W
  UI --> I
  H --> I --> D
  E -. opt-in daily sums only .-> J --> K
```

---

## Screenshots

### Active State (Light Mode — Filling Glass, Glowing Lamp, Shaded Leaf)
<img src="docs/screenshots/web-active-light.png" alt="Unified Ripple app in light mode showing filled glass with uncertainty band, glowing lamp, and shaded leaf" width="100%" />

### Unified Web App (Dark Mode)
| Today at a Glance | My Week | Deploy Frame Chooser |
| :---: | :---: | :---: |
| <img src="docs/screenshots/web-today.png" alt="Unified web app Today tab" width="280" /> | <img src="docs/screenshots/web-week.png" alt="Unified web app My Week tab" width="280" /> | <img src="docs/screenshots/web-deploy-frame.png" alt="Unified web app Deploy Frame tab" width="280" /> |

### Browser Extension (Popup & Story Dashboard)
| Extension Popup (`360 px`) | Story Dashboard |
| :---: | :---: |
| <img src="docs/screenshots/extension-popup.png" alt="Ripple Chrome extension popup" width="320" /> | <img src="docs/screenshots/extension-dashboard.png" alt="Ripple extension story dashboard" width="320" /> |

---

## Tech Stack & Monorepo

| Workspace | Purpose | Stack |
| --- | --- | --- |
| [`apps/web`](apps/web) | Unified sidebar app & live demo ([ripple-4ij.pages.dev](https://ripple-4ij.pages.dev)) | React 19, Vite, TypeScript, Playwright + `axe-core` |
| [`apps/extension`](apps/extension) | Manifest V3 extension (Bead, Popup, Story Dashboard, First Run) | WXT, React 19, Dexie (IndexedDB), `dexie-react-hooks` |
| [`apps/desktop`](apps/desktop) | Coding agent `.jsonl` log scanner & `127.0.0.1` local model listener | Tauri v2 (Rust), React 19, Vite |
| [`apps/api`](apps/api) | Optional opt-in sync for daily totals & 50-user community average | FastAPI, Pydantic, Postgres ([`schema.sql`](apps/api/schema.sql)) |
| [`packages/ui`](packages/ui) | Design tokens, `Glass`, `Lamp`, `Leaf`, `TodayGlance`, Storybook | React 19, `motion`, `@fontsource`, Storybook 8, `@storybook/addon-a11y` |
| [`packages/engine`](packages/engine) | Pure TypeScript estimation & range math | TypeScript, Vitest |
| [`packages/schema`](packages/schema) | Privacy-enforced data contract (zero prompt/reply text fields) | Zod, TypeScript |
| [`packages/adapters`](packages/adapters) | Per-site DOM adapters & debounced `MutationObserver` watcher | TypeScript, jsdom |
| [`data/factors`](data/factors) | Versioned emission/water/energy factors & source audit | [`v1.json`](data/factors/v1.json), [`SOURCES.md`](data/factors/SOURCES.md) |

---

## Quick Start

### 1. Run the Unified App Locally
```bash
git clone https://github.com/Husain-Taher/Ripple.git
cd Ripple
npm install
npm start
```
Open **`http://localhost:5173`** in your browser.

### 2. Load the Browser Extension in Your Existing Chrome / Edge
```bash
npm run build --workspace=@ripple/extension
```
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `apps/extension/.output/chrome-mv3`.
3. Open the popup once to finish the 3-tap **First Run** and pick which AI sites to enable.

### 3. Deploy the Web App to Cloudflare Pages
```bash
npx wrangler login
npm run deploy:web
```

---

## Quality, Privacy & Verification

- **Frontend Directive:** [`CLAUDE.md`](CLAUDE.md) & [`.agents/rules/frontend-directive.md`](.agents/rules/frontend-directive.md)
- **Privacy Policy & Permission Justifications:** [`PRIVACY.md`](PRIVACY.md)
- **Factor Sources & Boundaries:** [`data/factors/SOURCES.md`](data/factors/SOURCES.md)

Run the full verification suite:
```bash
npm run typecheck
npm test
npm run build
npm run test:e2e --workspace=@ripple/web
npm run build-storybook
```
