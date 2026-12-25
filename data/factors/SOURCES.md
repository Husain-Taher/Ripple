# Ripple Factor Sources (`v1.json` · version `2026.12.1`)

Every number in `v1.json` is explicitly marked as **Sourced** or **Placeholder**.
Different providers use different measurement boundaries, so Ripple **never** ranks providers against each other.

## Size Cutoffs

- `mediumOutputChars`: `1500` — **Placeholder** (to be calibrated with user study / EcoLogits).
- `largeOutputChars`: `6000` — **Placeholder** (to be calibrated with user study / EcoLogits).
- Medium/large scaling multipliers (`likely * 2`, `high * 2`) — **Placeholder**.

## Providers

### `chatgpt` (`basis: "provider"`)

- **Energy (Wh)**: `[0.17, 0.33, 2.7]`
  - `0.17` (low): **Placeholder**
  - `0.33` (likely): **Sourced** — OpenAI July 2026 sample median (ChatGPT and Codex).
  - `2.7` (high): **Sourced** — OpenAI July 2026 sample 90th percentile.
- **Water (mL)**: `[0.46, 0.91, 12]`
  - `0.46` (low): **Placeholder**
  - `0.91` (likely): **Sourced** — OpenAI July 2026 sample median (on-site `0.002 mL` + power generation `~0.91 mL`).
  - `12` (high): **Sourced** — OpenAI July 2026 sample average/high-end (`0.97 mL` on-site + `~11 mL` power generation).
- **Carbon (g CO2e)**: `[0.08, 0.15, 1.2]`
  - `0.08` (low): **Placeholder**
  - `0.15` (likely): **Sourced** (secondary coverage of OpenAI median).
  - `1.2` (high): **Placeholder**

### `gemini` (`basis: "provider"`)

- **Energy (Wh)**: `[0.12, 0.24, 2.0]`
  - `0.12` (low): **Placeholder**
  - `0.24` (likely): **Sourced** — Google May 2025 median for a Gemini text prompt.
  - `2.0` (high): **Placeholder**
- **Water (mL)**: `[0.13, 0.26, 2.2]`
  - `0.13` (low): **Placeholder**
  - `0.26` (likely): **Sourced** — Google May 2025 median for a Gemini text prompt (narrower boundary than OpenAI; do not compare directly).
  - `2.2` (high): **Placeholder**
- **Carbon (g CO2e)**: `[0.015, 0.03, 0.25]`
  - `0.015` (low): **Placeholder**
  - `0.03` (likely): **Sourced** — Google May 2025 median for a Gemini text prompt.
  - `0.25` (high): **Placeholder**

### `other` (`basis: "rough"`)

Used for `claude`, `perplexity`, `copilot`, and `other` until provider-specific or EcoLogits factors are added.

- **Energy (Wh)**: `[0.1, 0.3, 3.0]` — **Placeholder**
- **Water (mL)**: `[0.1, 0.9, 12]` — **Placeholder**
- **Carbon (g CO2e)**: `[0.03, 0.15, 1.3]` — **Placeholder**
