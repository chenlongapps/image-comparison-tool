# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Mixed audience, personal and professional. Designers and developers use it during asset QA — comparing an export or recompressed file against the original, checking retouching, animation frames, or before/after video. Content creators use it to verify GIF/APNG/animated WebP and video encodes before publishing. Visitors also arrive for one-off comparisons with no account and no prior context.

The job: put two pieces of media side by side, get them aligned, and judge the difference quickly without sending files anywhere.

## Product Purpose

A single-screen browser tool that loads two media files and lets the user inspect them together. It exists because ordinary viewers show one file at a time and make it hard to compare the exact same region, frame, or moment.

Success means a user can drop two files, align them, and reach a confident judgement — same spot zoomed, same moment played — within seconds, and close the tab knowing nothing was uploaded.

## Positioning

A neighboring tool could not truthfully copy the combination: images, GIF, APNG, animated WebP, and video pair freely in one comparison surface, with linked zoom/pan and playback seeked by relative progress per file — and every byte decoded locally in the browser, with no account, upload, or backend.

The three pillars are equal and mutually reinforcing: local-only privacy, any media combination with linked playback, and a minimal single-purpose tool.

## Operating Context

- Desktop browser is the primary setting; trackpads and touch screens are supported (pinch zoom, two-finger pan) but mobile is not the design target.
- Media arrives by drag-and-drop, file picker, or clipboard paste (`Ctrl+V` / `Cmd+V`).
- Used mid-workflow during design QA, compression checks, export verification, and pre-publish review; usually a short, repeat session rather than a destination.
- The comparison view is the product: one screen, two panels, with controls layered over the media.
- Deployed as static files to GitHub Pages and a mirror domain; also runnable locally with `npm run dev` / `npm start`.

## Capabilities and Constraints

Confirmed capabilities:

- Any pairing of static images (JPG, PNG, WebP, SVG), animations (GIF, APNG, animated WebP), and video (MP4, WebM, MOV).
- Side-by-side and swipe comparison with a draggable A/B divider (keyboard-operable when focused).
- Zoom 0.1×–10× and pan, either locked across both panels or independent per panel for alignment. The readout counts real pixels and toggles between the fit scale and 1:1 for judging compression at native resolution.
- Playback and timeline controls for animations and videos; linked play/pause and seek by the same percentage of each file's duration. Speed, loop count, and natural endings stay independent.
- Reset restores the fit scale, centred and locked, pausing at the start; Clear asks for confirmation, then removes both files.
- Automatic dark mode and English / 简体中文 interface with persisted preference.
- Browser-local processing only; files clear when the page closes.

Constraints:

- Desktop-first; touch and trackpad gestures are supported but secondary.
- Must remain a static export (`output: 'export'`): no API routes, no server-side rendering, no backend state.
- Any subpath deployment (e.g. GitHub Pages) must keep working through `NEXT_PUBLIC_BASE_PATH`.
- English and Simplified Chinese must ship in parity; no user-facing string lands in only one locale.
- MIT-licensed and self-hostable; nothing may depend on a private service.
- Animation decoding is capped at 4 million pixels and 4096 pixels per side; downsampling may reduce fine detail.
- Clipboard paste preserves animation only when the original file is available; a pasted bitmap is a static image.
- PWA behavior is managed through `@ducanh2912/next-pwa`; new dependencies must be compatible with static export.

Undecided: no formal accessibility standard (e.g. a WCAG level) has been adopted.

## Brand Commitments

- Name: 多媒体对比工具 in Chinese, “Image Comparison Tool” / “Media Compare” in English.
- Author/creator: Chen Long. Repository: `chenlongapps/image-comparison-tool`.
- Voice: plain, direct, instructional. Short sentences; no marketing superlatives; privacy stated as fact, not a promise.
- Existing identity assets: the icon set in `public/` (`icon.svg`, `icon-16/32/180/512.png`, `apple-touch-icon.png`), PWA manifest, and the `image.png` README preview.
- The interface has an established glass-surface control language (Glisse `Glass`); keep existing business controls rather than introducing a second refraction system.
- No logo redesign, rename, or rebrand has been requested.

## Evidence on Hand

- `README.md` / `README.zh-CN.md`: features, control table, animation and clipboard notes, development and deployment.
- `public/llms.txt`: canonical product summary and usage notes.
- `public/samples/original.jpg` and `public/samples/recompressed.jpg`: real sample pair used by “Try a sample”.
- `image.png`: current product screenshot used as the README preview.
- Live deployments: GitHub Pages (`chenlongapps.github.io/image-comparison-tool/`) and mirror (`image-compare.chenlong716.dpdns.org/`).
- Working code, locale dictionaries, and browser regression tests in `tests/` are the authoritative record of behavior.
- No user testimonials, usage metrics, pricing, or benchmark claims exist; do not fabricate them.

## Product Principles

1. **Nothing leaves the browser.** Any feature that would require an upload, account, or server round-trip is out of scope.
2. **The comparison is the product.** Every addition must make aligning and judging two files faster; anything that competes with the two panels is suspect.
3. **Media type should not change the workflow.** Images, animations, and video share one interaction model; special cases are explained in place, not split into separate modes.
4. **Judgement needs the same coordinates.** Linked zoom, pan, and relative-progress seek exist so both sides show the same spot and moment by default; independence is an opt-in for alignment.
5. **One screen, no setup.** No onboarding wizard, settings page, or project state — open, drop, compare, close.

## Accessibility & Inclusion

Keyboard support already exists for panning images, seeking ±0.5 s, play/pause (`Space`), and operating the divider. Scrollable regions are keyboard-focusable, status and error messages reach live regions, and reduced-motion behavior is respected. No formal conformance target (WCAG level) has been chosen yet; treat that as an open decision rather than an unstated requirement.
