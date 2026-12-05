# Design: E-Rapor Nusantara

The locked system. Every Hallmark run reads this first and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: editorial
- Shape of the first page: app screen
- Theme: Grid (dealt 3/3, seed e-rapor-nusantara-academic-grading-6c60·6491acb1·2026-12-05·r1)
- Axes: light/grotesk-sans/cool · posture: full-palette

## Tokens
`src/app/tokens.css` is the source of truth. The roles:
```css
:root {
  --color-paper: oklch(97.5% 0.005 90);  --color-paper-2: oklch(94.2% 0.006 90);  --color-paper-3: oklch(90.5% 0.008 90);
  --color-ink: oklch(19% 0.022 266);  --color-ink-2: oklch(31% 0.02 266);  --color-muted: oklch(47% 0.016 266);  --color-rule: oklch(87.5% 0.008 90);
  --color-accent: oklch(44% 0.2 266);  --color-accent-ink: oklch(97.5% 0.005 90);  --color-focus: oklch(46% 0.2 266);
  --color-field: oklch(44% 0.2 266);  --color-field-ink: oklch(97.5% 0.005 90);
  --color-mark: oklch(57% 0.215 29);  --color-mark-ink: oklch(97.5% 0.005 90);
  --font-display: "Radio Canada Big", ui-sans-serif, system-ui, sans-serif;
  --font-body: "Radio Canada", ui-sans-serif, system-ui, sans-serif;
  --font-outlier: var(--font-display);
  --radius-card: 0;  --radius-pill: 0;  --rule-hair: 1px;  --shadow-card: none;
}
```
The spacing scale, the type scale, the easings and the durations are the scaffold's and live in `src/app/tokens.css`.

## Jenjang Mapping (Grid Three-Role Palette)
- SD: `--color-mark` (Swiss red) with `--color-mark-ink`
- SMP: `--color-field` (Ultramarine) with `--color-field-ink`
- SMA: `--color-ink` (Blue-black ink) with `--color-paper`

## Controls
- Primary: solid `--color-ink` fill with `--color-paper` text · radius `0` · height `40px` (app) / `52px` (login)
- Secondary: transparent or `--color-paper` with `1px` hairline rule or bottom underline turning `--color-mark` on hover · same radius and height

## Motion
- Character: brisk state-only (`--dur-micro` 120ms, `--dur-short` 220ms on `--ease-out`); no scroll reveals, no parallax; under reduced motion all transitions end immediately.

## Exports
`src/app/tokens.css` and `src/app/base.css` imported into `src/app/globals.css` with Tailwind CSS v4 `@theme static`.
