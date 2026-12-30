---
name: Media Compare
description: A single-screen, local-only comparison surface for images, animations and video.
colors:
  paper: "oklch(1 0 0)"
  ink: "oklch(0.145 0 0)"
  bed: "oklch(0.97 0 0)"
  bed-dark: "oklch(0.269 0 0)"
  hairline: "oklch(0.922 0 0)"
  quiet: "oklch(0.52 0 0)"
  quiet-dark: "oklch(0.708 0 0)"
  focus: "oklch(0.708 0 0)"
  unlock: "oklch(0.666 0.179 58.318)"
  danger: "oklch(0.577 0.245 27.325)"
typography:
  display:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.5rem, 2.9vw, 2.5rem)"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
  body:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.625
    letterSpacing: "0em"
  meta:
    fontFamily: "SF Mono, Monaco, Cascadia Code, Roboto Mono, Consolas, Courier New, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0em"
  label:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  panel: "16px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "oklch(0.205 0 0 / 0.9)"
  button-ghost-icon:
    textColor: "{colors.quiet}"
    rounded: "{rounded.lg}"
    size: "28px"
  glass-toolbar:
    backgroundColor: "rgb(255 255 255 / 0.03)"
    rounded: "{rounded.panel}"
    padding: "6px 12px"
  glass-chip:
    backgroundColor: "rgb(255 255 255 / 0.03)"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  keycap:
    backgroundColor: "oklch(0.97 0 0 / 0.6)"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "24px"
  media-scrub:
    backgroundColor: "oklch(0.62 0 0)"
    rounded: "{rounded.sm}"
    height: "4px"
  confirm-dialog:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.panel}"
    padding: "24px"
---

# Design System: Media Compare

## Overview

**Creative North Star: "The Light Table"**

The interface is a light table with two transparencies on it. The media is lit — it is the only thing with brightness, color and detail — and every control is a piece of glass resting at the edge of the frame: readable, cool to the touch, and never in the way. A user arrives mid-workflow, drops two files, and for the next thirty seconds the screen belongs to the pixels. Chrome that draws attention to itself has failed, which is why the toolbar floats at seven percent tint and the panels meet at a one-pixel hairline instead of a border, gap or card shadow.

That neutrality is a measurement stance, not a stylistic blank. The palette is a pure OKLCH neutral ramp — zero chroma from 0.145 to 1.0 — so nothing in the UI tilts the judgement of a color-managed export. The only chromatic event in the entire chrome is amber, and it means exactly one thing: the two views have been unlocked from each other. When a state can be misread as content, it gets a hue; everything else stays grey. Color in the product comes from the user's own files.

Anti-references: colorful SaaS gradients, card-heavy dashboards, onboarding confetti, and decorative illustrations. This tool has one surface, no destinations, and no reason to celebrate a drop.

**Key Characteristics:**
- Single non-scrolling screen; the comparison area is `h-dvh` minus nothing.
- Monochrome OKLCH neutral ramp; amber is the only accent and encodes unlocked independent views.
- Real glass refraction (Glisse) at 3–16% tint, 12–16px radii, no second refraction system.
- Chrome that overlaps the user's file — swipe mode, or a panel zoomed past its frame — inverts to a dark scrim with white text.
- Hairlines (1px, white/20) for every separation; shadows are reserved for things that are literally above the page — dialog and toast.
- System font stack for prose, SF Mono for every number: zoom percentage, dimensions, timecode, keycaps.
- Automatic dark mode by `prefers-color-scheme`; both modes ship, neither is "the real one".

## Colors

A zero-chroma neutral ramp that inverts for dark mode, plus one amber exception.

### Primary

- **Ink** (`oklch(0.145 0 0)`): body text, headings, and the solid "Choose media" action. In dark mode the role inverts — the primary button becomes `oklch(0.985 0 0)` with ink text, so the strongest button is always the one that contrasts most with its canvas.
- **Paper** (`oklch(1 0 0)`): the light-mode canvas and the label color on solid ink buttons. Panels never use paper; they use the bed below so the media edges are visible.

### Neutral

- **Bed** (`oklch(0.97 0 0)` light / `oklch(0.269 0 0)` dark): the media panel background behind transparent PNGs, SVGs and GIFs. This is the one surface that must never be white in dark mode, because a transparent export judged on white would be judged wrongly.
- **Hairline** (`oklch(0.922 0 0)` / `oklch(0.269 0 0)`): panel borders, dialog rules, keycap outlines, range track. Separations never exceed 1px.
- **Quiet** (`oklch(0.52 0 0)` / `oklch(0.708 0 0)`): muted foreground — hints, captions, sizes, explanatory text. The light step is 0.52 rather than 0.556 because hints sit on the `0.97` bed, where 0.556 only measured 4.35:1; 0.52 clears 5.04:1 without tinting the ramp. Toolbar icons sit at `neutral-600` in light and `white/70` in dark, i.e. this same role expressed as an alpha over glass.
- **Focus** (`oklch(0.708 0 0)` / `oklch(0.439 0 0)`): the ring token, drawn as a 3px `ring-ring/50` halo on solid surfaces. Controls that sit over the user's media (toolbar, delete, playback, scrub) use the on-media ring instead: a 2px white ring plus a 4px `ink/75` outer edge, so focus reads on a white sky and a black frame alike. The swipe handle keeps `sky-400` at 2px with a 4px offset.

### Tertiary

- **Unlock Amber** (`oklch(0.666 0.179 58.318)` light / `oklch(0.828 0.189 84.429)` dark): the independent-view state only — unlocked toolbar button, amber lock glyph in the help sheet, and the amber fill (`amber-100/50` / `amber-900/30`) behind it.
- **Danger** (`oklch(0.577 0.245 27.325)`): destructive token; the error toast uses `red-700` / `red-300` text instead, and success uses `green-700` / `green-300`.

### Named Rules

**The One Hue Rule.** Amber is the only accent in the chrome and may only mean "views are no longer linked." A second accent, or amber used for emphasis, breaks the scale's ability to report state.

**The Zero Chroma Rule.** Structural UI colors carry 0 chroma in OKLCH. Tinting the frame tints the judgement.

## Typography

**Display / Body / Label Fonts:** the platform UI stack (`system-ui, -apple-system, …`) for everything that speaks, and `SF Mono, Monaco, …` for everything that measures. The sans stack renders as SF on macOS, Segoe on Windows and Roboto on Android, so the tool inherits each platform's text rendering instead of shipping a webfont that would look foreign in a native window.

### Hierarchy

- **Display** (500, `clamp(1.5rem, 2.9vw, 2.5rem)`, 1.2, -0.025em, `text-balance`): the opening question on the empty stage only. It appears once per session and never inside the comparison view.
- **Title** (500, `0.9375rem`): toolbar product name, dialog title, help section headings. The step down from display is deliberately large; there is no mid-size headline role.
- **Body** (400, `0.875rem`, 1.625): help copy and panel hints. Long-form help text is capped at `34rem` and 1.65 line-height.
- **Label** (400, `0.75rem`, 1.5): formats list, caption under the divider diagram, metadata rows. Muted color is what distinguishes a label from a body line, not size or weight.
- **Meta** (400, `0.75rem`, mono): the zoom readout, `width × height`, `current / duration` timecode, version string and keycaps. The readout reports the real pixel percentage (`fit × user scale`), and shows `适配` / `Fit` when the media sits at its fit scale; clicking it toggles between fit and 1:1. Every quantity in the product is monospaced so digits don't reflow while scrubbing.

Body text never exceeds `0.9375rem` in the comparison view; only the empty stage is allowed display type, because it is the one moment the product is explaining itself rather than showing media.

## Layout

One screen, no scroll: `h-dvh` column with an absolutely positioned toolbar and a `flex-1` comparison area. On `md` and above the area is two `flex-1` panels split by a 1px hairline; below `md` the panels stack vertically with a 1px horizontal hairline. In wipe mode both panels collapse into the same `absolute inset-0` stack, clipped by `inset(0 calc(100% - var(--wipe-position)) 0 0)` (left) or its mirror (right), and the divider rides that CSS variable.

The toolbar is centred with `left-1/2 -translate-x-1/2`, `top: 12px`, `max-width: calc(100vw - 1.5rem)`, and its own internal padding of `6px 8px` (`md: 6px 12px`). The zoom readout sits between the wipe toggle and the zoom cluster and is itself a button, so the fit/1:1 switch costs no extra width — important at 320px where the bar is already 292px wide. Panel chrome sits at fixed corners: dimension and filename chips at `bottom: 12px`, `left/right: 12px`; the delete button at `top: 12px` (A panel pushed to `top: 64px` under the mobile toolbar). The dynamic-media control bar centres at `bottom: 48px`, or at ¼ / ¾ width when wiped. The dimension chip always carries the panel letter (`A 1600 × 1000`), in both split and wipe mode, because the hints and paste toast refer to A and B by name.

Spacing rhythm is 6 / 8 / 12 / 16 / 24. Controls inside glass use 6px vertical padding and 8–12px gaps; content blocks in the help sheet separate by 28px (`mt-7`) with no rules between sections. Breakpoint is a single one: `768px`, used both for the split direction and for the desktop-only keyboard shortcuts and toolbar items.

## Elevation & Depth

Depth is optical, not stacked. The page has no shadow system for panels; distance comes from glass refraction, 1px hairlines, and the media's own brightness.

**Shadow Vocabulary**
- `shadow-[0_0_1px_1px_#0008]` — the wipe divider line: a 1px white line with a hard 1px black halo so it stays visible on white and black regions of any image.
- `shadow-md` — the swipe handle only, on top of `ring-1 ring-white/75`.
- `shadow-2xl` — the help and confirm dialogs, the only elements that genuinely float above the page.
- `ring-1 ring-white/75` on the handle and glass tint at 3–16% do the work shadows would normally do for chips.

**Named Rules**

**The Hairline Rule.** Separation is a 1px line or nothing. No gap-based cards, no inset panels, no border-plus-shadow pairs on the comparison surface.

**The Glass Never Wins Rule.** Glass tint stays between 3% (clear) and 16% (regular). If the chrome is easier to read than the pixels underneath it, the tint is wrong — not the media.

**The On-Media Rule.** Glass carries chrome over the bed; over the user's own file it cannot carry text. Anything that floats on the media — metadata chips, the playback bar, the delete affordance — switches to the swipe handle's dark scrim (`neutral-900/70`) with white text. That is the default in swipe mode, and it also engages when zooming or panning makes the media fill a panel in split mode. A photograph has no predictable luminance, so legibility is bought with the scrim, not with more glass.

**The Inversion Rule.** Dark mode is a true inversion of the neutral ramp, not a dimmed light mode: primary buttons go light, the panel bed goes to `oklch(0.269)`, and glass text flips from `neutral-800` to white at 70% opacity.

## Shapes

Radii step by 2px and never reach a pill except where the control is circular by nature: 6px keycaps, 6px for the 12px scrub thumb, 8px solid buttons, glass chips and the delete affordance, 10px toolbar icon buttons, 12px glass control bars, 16px toolbar container, dialog and drop-target outline, 22px (half of 44px) for the swipe handle. Media itself is never rounded and never bordered — a radius on the image would be a crop.

Borders are 1px and low-contrast (`border-border`, `border-border/70` in the dialog, `white/20` in dark hairline separators). The empty stage's drop target is the only dashed line in the product: `border-dashed` at `inset: 12px`, appearing only while a drag is over the page. Clipping is used functionally, not decoratively: the wipe clip-path, and `overflow-hidden` so the toolbar's refraction doesn't bleed past its radius.

## Components

**Toolbar (glass).** A single Glisse glass bar, 16px radius, `frost={0.1}`, holding product name, a wipe toggle, mono zoom readout, zoom out / in / reset, a link toggle, clear, language, help and GitHub. Icon buttons are 28px (`h-7 w-7`, `rounded-lg`), `text-neutral-600` in light and `white/70` in dark, hover reveals `white/30` (light) or `white/20` (dark) and darkens the glyph. Disabled state is `opacity-50` with `pointer-events-none`; active wipe is a `neutral-900/10` well. The readout is a ghost button in mono, showing the real pixel percentage or `适配` / `Fit`; it toggles between the fit scale and 1:1 and is a plain span when the media is already at 1:1 (nothing to switch). Every control in the bar uses the on-media focus ring so it survives being dragged over a photograph, and the bar itself swaps to a `neutral-900/75` scrim with the dark palette whenever either panel's media covers it. Below `md` the last four actions collapse into an `Ellipsis` menu rendered in its own glass panel *outside* the toolbar container so the rounded clip doesn't cut it.

**Primary Button.** Solid ink block, `0 20px` padding, 40px tall for the stage action, 8px radius, 14px/500 label with 8px icon gap. Hover drops to 90% ink. Focus is a 3px ring at 50% opacity with a border-ring swap; invalid state turns the ring destructive. The only place two buttons sit side by side is the empty stage: solid "Choose media", then a ghost "Try a sample" at muted color.

**Glass Chip (metadata).** 12px radius, `frost={0.1}`, `6px 12px` padding, 12px label, always prefixed with the panel letter. Dimensions and timecode use mono; the filename chip is `min-w-0 max-w-full` with a single-line truncate and a mid-string ellipsis computed in canvas so both ends of the name survive (`head…tail.ext`). Chips never wrap and never push each other; the dimension chip is `shrink-0`, the filename chip absorbs the shrink, and the filename budget reserves the letter, the +12px it adds, and the chip padding. When the media covers the panel — swipe mode, or a zoomed split view — both chips drop glass for the on-media scrim with white text, because the media behind them can be any luminance; the swap is a 150ms colour transition, not a re-layout.

**Media Panel (empty state).** The whole panel is a label: a 40px `ImageIcon` at 40% opacity, one 14px hint line, `hover:bg-muted/50`. It is a drop target, a click target and a keyboard target in one element; there is no separate dashed box in the resting state.

**Swipe Divider.** A 1px full-height line plus a 44px circular handle (`bg-neutral-900/90`, `ring-white/75`, `ChevronsLeftRight` at 20px) clamped to `22px … calc(100% - 22px)`. It is a real `role="slider"` with `aria-valuenow`, arrow keys move 1% and Shift moves 10%, Home/End jump to the ends. Dragging writes a CSS variable directly and does not re-render the media layers.

**Dynamic Media Controls.** A 12px-radius glass strip holding ghost play/pause, the scrub control, and a mute toggle for video only. The scrub input is a 28px-tall hit area (the strip stays 40px) with a 4px track and a 12px thumb: the track sits at `oklch(0.62)` light / `white/40` dark for ≥3:1 against the bed, while the thumb is ink / white. Keyboard focus uses the on-media ring. In swipe mode the strip switches to the same dark scrim as the chips (`.scrub-on-dark`) and moves to ¼ / ¾ width. It stops propagation so scrubbing never pans the image, and reports `current / duration` through `aria-valuetext`.

**Opening Stage.** A full-bleed `bg-background` overlay (`z-20`) with a `34rem` centred column: display question, one body paragraph, the two buttons, the formats line, and one plain privacy line. Panels are not mounted while it is up, so no hidden hint text sits under it. Dragging over it reveals an inset dashed outline at `foreground/30` with a 3% wash; the highlight clears only when the pointer leaves the whole stage, so crossing between children doesn't flicker. The primary button turns into a spinner plus `正在处理…` while the first file decodes, so dropping a large file is never silent.

**Help Dialog.** Bottom sheet on mobile, centred card on desktop, `max-w-[34rem]`, `max-h-[88dvh]`, 16px radius, `shadow-2xl`. Header and footer are fixed (`border-b/70`, `border-t/70`), the body scrolls with `overscroll-contain` and is `tabIndex={0}` so arrow keys and Page Down work once it is focused. A mask fade appears on the body's bottom edge only while more content remains below, so the cut never reads as a layout bug. Sections are separated by 28px of space and nothing else. Keycaps are 24px `kbd` elements at 12px mono with a hairline border and `bg-secondary/60`. Enter animation: fade plus slide-from-bottom on mobile, zoom-95 on desktop, `motion-safe` only. Focus is trapped, ESC closes, and focus returns to the trigger on close.

**Confirm Dialog.** A 26rem centred card over the same `black/40` scrim for destructive Clear. Title at 15px, one body line, ghost `取消` then solid `清空`; focus starts on cancel, Tab cycles inside, ESC and backdrop cancel, focus returns to the toolbar trigger. No red button: the palette's only accent stays amber, and the copy carries the warning.

**Toast.** Glass at `frost={0.15}`, 16px radius, `min-width: 280px`, top-centre at `80px`. It carries a 16px semantic glyph and a 14px/500 message: green for success, red for error, foreground for info. Auto-dismiss at 3s, enter via fade plus slide-from-top, `motion-safe` only. Announcement lives in two always-mounted live regions — `role="status"` (polite) for success/info and `role="alert"` (assertive) for errors — so the message is spoken even though the card itself mounts late; a single timer ref means a newer toast cancels the older one instead of being cleared early.

## Do's and Don'ts

### Do:

- **Do** keep every non-media surface at zero chroma in OKLCH (`oklch(… 0 0)`); tint enters the frame only when the user's file carries it.
- **Do** reserve amber (`oklch(0.666 0.179 58.318)` / `oklch(0.828 0.189 84.429)`) for the unlocked-views state, and nothing else.
- **Do** render every number in mono at 12px: `Math.round(scale * fit * 100)%`, `width × height`, `x.xs / y.ys`; the readout must report real pixels, not the fit-relative multiplier.
- **Do** use the dark on-media scrim whenever chrome carries text over the user's file — swipe mode, or a zoomed split panel.
- **Do** use 1px hairlines for separation and keep radius steps at 6 / 8 / 10 / 12 / 16px.
- **Do** float controls as glass chips at `frost={0.1}` and keep the media area free of permanent chrome.
- **Do** keep both themes real: panel bed `oklch(0.97)` light / `oklch(0.269)` dark, primary button inverting from ink to near-white.
- **Do** keep the drag, click and keyboard paths on one element, so the whole panel is the drop target.
- **Do** write `motion-safe:` on entry animations and leave them out entirely when reduced motion is requested.

### Don't:

- **Don't** add a second refraction or blur system; Glisse `Glass` is the only glass, and it is disabled (`backdrop-filter: none`) while media plays to protect frame rate.
- **Don't** put a radius, border or shadow on the media itself — the image is the object being judged.
- **Don't** wrap the comparison in cards, gaps, or a scrolling page; the layout is `h-dvh` with a `flex-1` canvas.
- **Don't** use `bg-background` (paper) as the media bed; transparent media would be judged against the wrong ground.
- **Don't** introduce a mid-size headline between the 15px title and the `clamp()` display, or a webfont in place of the system stack.
- **Don't** use accent color, gradients, illustrations or celebratory motion to signal a successful upload; a 3s semantic toast is the whole ceremony.
- **Don't** let toast copy or labels carry marketing superlatives — voice is plain, direct, instructional.
- **Don't** leave a number, filename or label sitting on glass alone over a photograph; that is what the on-media scrim is for.
- **Don't** add pill-shaped controls; the only circular elements are the 44px swipe handle, icon buttons, and the 12px scrub thumb.
