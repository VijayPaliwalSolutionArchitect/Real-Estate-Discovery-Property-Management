# PropSphere AI — Prism RGB Theme Style Taxonomy

**Taxonomy:** `docs/STYLE_TAXONOMY_PRISM_RGB_UPDATE.md`  
**Date:** `2026-12-30`  
**Replaces:** Legacy single-hue **Azure Blue** theme (`#050d1a` / `#2da0ff` / `#50e6ff`)  
**Paired With:** **Warm Amber** theme (`#160e0b` / `#ff8a3d` / `#ffb547` / `#ff5f6d` — preserved unchanged)

---

## 1. Design Rationale
A single-hue blue palette felt overly sterile for a multi-market real estate marketplace. **Prism RGB** pairs calm, deep obsidian neutral surfaces (avoiding pure `#000000`) with a disciplined **Red / Emerald-Green / Electric-Blue** functional triad so verified trust badges, pricing, alerts, and primary CTAs carry clear semantic separation at WCAG AA contrast.

*(Note: A Stitch project was initialized at `projects/9018960768249615696`, where `DESIGN.md` and a 1440×900 showcase screen were generated. Because the reconnected Stitch MCP account returned a permission error when downloading those files, this token implementation was authored directly using the workspace's `ui-styling`, `frontend-design`, and `web-accessibility` standards.)*

---

## 2. Color Token Comparison

| CSS Variable | Prism RGB (`data-theme="dark"`, default) | Warm Amber (`data-theme="light"`) | Role |
|---|---|---|---|
| `--surface-base` | `#0b0c10` | `#160e0b` | Page canvas |
| `--surface-raised` | `#13151b` | `#231712` | Cards, header, modals |
| `--surface-raised-2` | `#1b1e27` | `#2f1f18` | Elevated overlays |
| `--brand-primary` | `#3b9eff` (Electric Blue) | `#ff8a3d` (Ember) | Primary interactive accent |
| `--accent-teal` | `#10d990` (Emerald Green) | `#ffb547` (Amber) | Verified badges, focus rings |
| `--accent-warm` | `#ff4d6d` (Crimson Red) | `#ff5f6d` (Coral) | Highlights, danger/alerts |
| `--rgb-red` | `#ff4d6d` | — | Triad Red token |
| `--rgb-green` | `#10d990` | — | Triad Green token |
| `--rgb-blue` | `#3b9eff` | — | Triad Blue token |
| `--text-primary` | `#f4f6fb` | `#f8efe3` | Primary readable text |
| `--text-muted` | `#9aa3b8` | `#c9b5a0` | Secondary / metadata text |
| `--border-subtle` | `rgba(148, 163, 194, 0.18)` | `rgba(255, 195, 130, 0.2)` | Card and divider hairlines |
| `--btn-grad` | `linear-gradient(95deg, #ff4d6d 0%, #10d990 50%, #3b9eff 100%)` | `linear-gradient(95deg, #ff5f6d, #ff8a3d 55%, #ffb547)` | Glowing CTA gradient |

---

## 3. Component & Interaction Updates
- **`apps/web/src/app/globals.css`**: Replaced Azure variables with Prism RGB tokens, added `--rgb-red` / `--rgb-green` / `--rgb-blue`, upgraded `.prism-grad` / `.az-grad` display gradient text, and expanded `.fx-card::after` spotlight border masks to sweep across all three RGB stops.
- **`apps/web/src/components/Navbar.tsx`**: Replaced the `Blue` (`Droplet`) radio button with `RGB` (`Palette` icon + `.prism-grad` label, `aria-label="Prism RGB theme"`). Kept the `Amber` (`Flame` icon, `aria-label="Amber theme"`) radio button unchanged.
