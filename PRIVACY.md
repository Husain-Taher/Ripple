# Ripple Privacy Policy

**Short version:** Your words stay on the page. Ripple counts reply length only, stores estimates on your own device, and never sells or shares your data.

## What Ripple Reads

When you use a supported AI site you have enabled, Ripple reads:
- Whether an assistant reply has finished streaming
- The character count of your prompt and the assistant's reply
- The visible model name (if shown), or `"unknown"`

Ripple **never** reads, logs, or stores prompt text, reply text, conversation titles, or page URLs. This is enforced in our data schema (`packages/schema/src/index.ts`), which has no field for text content.

## Where Data Lives

- **Browser Extension:** Estimates are saved locally in your browser's IndexedDB (`ripple`).
- **Desktop App:** Coding agent logs are read only from folders you explicitly pick, and totals stay on your device.
- **Optional Sync (Off by default):** Only if you turn on sync does Ripple upload daily numeric totals (`day`, `provider`, `replies`, `energy`, `water`, `factor_version`). You can erase all synced rows at any time with `DELETE /v1/me` or delete all local data in the dashboard.

## Why Each Permission Is Requested

| Permission | Why Ripple needs it |
| --- | --- |
| `storage` | Remember your floating bead position, per-site hide toggle, pause state, and first-run completion. |
| `https://chatgpt.com/*`, `https://chat.openai.com/*` | Detect finished replies and show the floating water drop bead on ChatGPT. |
| Optional hosts (`claude.ai`, `gemini.google.com`, `www.perplexity.ai`, `copilot.microsoft.com`) | Requested **only** if you turn on those sites during First Run or in settings. |

## Contact & Deletion

To delete all local data, open **See my week** in the popup and click **Delete all my data**.
