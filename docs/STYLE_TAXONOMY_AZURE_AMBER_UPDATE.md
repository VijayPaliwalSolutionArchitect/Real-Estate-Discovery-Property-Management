# Style Taxonomy & Design System Update — Azure Dark & Warm Amber Light

| Field | Value |
|---|---|
| Document ID | `PSP-STYLE-TAXONOMY-v3.1` |
| Taxonomy | `Design System / CSS Tokens / Motion / Accessibility` |
| Reference Inspiration | SHIVAM ITCS Dual-Theme Reference (`Home 1 · Azure` & `Home 2 · Ember`) |
| Applied To | **PropSphere AI** (`apps/web`) & **Sattva** (`Sattva/apps/web`) |

---

## 1. What Was Taken From the Reference Design & Where to See It

| Visual / Interaction Element | Reference Source | Where to See It in PropSphere AI |
|---|---|---|
| **Azure Blue Dark Theme** (`#050d1a` base, `#0d2040` card, `#2da0ff` sky, `#50e6ff` cyan, `#e8f3ff` ice) | `Home 1 · Azure` `:host` | Default theme on all pages (`globals.css`), toggled via Moon icon in header |
| **Warm Amber Light Theme** (`#fdf8f2` cream base, `#ffffff` card, `#d95d16` ember, `#ffb547` amber, `#1c120e` ink) | `Home 2 · Ember` `:host` | Light theme toggled via Sun icon in header (`[data-theme="light"]` in `globals.css`) |
| **Interactive Network Constellation Canvas** (`#net`) | `Home 1 · Azure` `<canvas id="net">` | Hero background on Home (`/`) via `NetworkCanvas.tsx` — reacts to pointer proximity |
| **Pointer-Tracking `.fx` Spotlight + 1.5px Masked Gradient Border** | `.fx::before` & `.fx::after` (`--mx`, `--my`, `mask-composite: exclude`) | Every `SpotlightCard` & `ListingCard` on `/`, `/search`, `/saved` (`MotionPrimitives.tsx`) |
| **3D Perspective Hover Tilt** (`perspective(700px) rotateY/rotateX`) | `Home 1` `.case-art` pointer tilt | Property photo headers inside `ListingCard.tsx` on mouse hover |
| **Azure / Amber Gradient Display Headline (`.az-grad`) & Glowing CTA (`.btn-glow`)** | `.az`, `.grad`, `.btn` | Home (`/`) hero `"Trust-First"` display text and `"Search Properties"` CTA |
| **Architectural Faint Grid Mask (`.hero-grid-mask`)** | `.cta-sec::before` masked grid | Home (`/`) hero background behind `NetworkCanvas` |

---

## 2. Token Mapping Table

| Token | Azure Dark (`[data-theme="dark"]`) | Warm Amber Light (`[data-theme="light"]`) |
|---|---|---|
| `--surface-base` | `#050d1a` | `#fdf8f2` |
| `--surface-raised` | `#0d2040` | `#ffffff` |
| `--brand-primary` | `#2da0ff` | `#d95d16` |
| `--accent-teal` | `#50e6ff` | `#b45309` |
| `--text-primary` | `#e8f3ff` | `#1c120e` |
| `--text-muted` | `#8fa8c4` | `#6b5344` |
| `--border-subtle` | `rgba(110, 175, 255, 0.18)` | `rgba(180, 95, 35, 0.20)` |

---

## 3. Accessibility & Performance Guardrails
- All pointer-tracking animations, canvas loops, and 3D tilts respect `prefers-reduced-motion: reduce` and `useReducedMotion()`.
- `NetworkCanvas` automatically pauses `requestAnimationFrame` when scrolled out of the viewport via `IntersectionObserver`.
- Text contrast ratios exceed **4.5:1** in both Azure Dark and Warm Amber Light modes, verified by `@axe-core/playwright`.
