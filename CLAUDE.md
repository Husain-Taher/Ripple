# Ripple Frontend Directive

Every screen, component, and state in Ripple is judged against this directive.

## Five Laws

1. **One screen answers one question.**
2. **Picture first, number second, explanation only on tap.**
3. **No more than three numbers visible at once.**
4. **No jargon on the main surfaces.** Tokens, PUE, and grid intensity live under "How we know".
5. **Calm, never shaming.** No red alarms, streaks, or leaderboards of guilt.

## The Signature: One Glass, One Lamp, One Leaf

These three objects are the whole identity:

| Object | Shows | Behavior |
| --- | --- | --- |
| **Glass (Vessel)** | Water | A drop falls when a reply finishes and the level rises. Solid level for the likely value and a faint band above it for the high estimate. Uses the vessel ladder (teaspoon 5 mL, small cup 50 mL, glass 250 mL, bottle 1000 mL, several bottles > 1 L). |
| **Lamp** | Energy | Glows, labeled with how long it would light a 10 W LED bulb (e.g. 0.33 Wh ≈ 2 min, 2.9 Wh ≈ 17 min). |
| **Leaf** | Carbon | Gains a soft shade as the total grows. |

Color never carries meaning alone, so each object keeps its shape and label.

## Visual System

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| Surface | `#F3F7F7` | `#0E1E2A` | Background |
| Ink | `#102B3F` | `#E8F1F2` | Text |
| Water | `#1677C8` | `#5BB6F0` | Water and primary actions |
| Lamp | `#E9A400` | `#FFC845` | Energy only |
| Leaf | `#2F7D5B` | `#6FCB9F` | Carbon only |

- **Typography:** `Bricolage Grotesque` for headlines and big values; `Atkinson Hyperlegible` for everything else. Bundled locally; never loaded from the network.
- **Motion:** Happens only when something changes — the drop (under 700 ms), the lamp warming, the panel opening. `prefers-reduced-motion` swaps all three for a simple fade.

## Words

| Say | Not |
| --- | --- |
| Large request | High token output |
| Likely about 1 mL, could be 11 mL | Confidence interval |
| We estimate this | We measured this |
| Ask everything in one message | Optimize your inference |

## Quality Bar

- A first-time user can explain the main screen after five seconds.
- WCAG 2.2 AA contrast, full keyboard use, and screen reader text for every object.
- The popup opens in under 200 ms and works at 360 px wide.
- Every screen has designed **empty**, **loading**, **paused**, and **"site changed, cannot read"** states.
- Never rank providers using figures with different measurement boundaries.
