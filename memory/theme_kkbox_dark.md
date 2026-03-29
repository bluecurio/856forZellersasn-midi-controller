---
name: Saved KKBOX Dark Theme
description: The original dark KKBOX-palette theme — saved so it can be restored if needed
type: project
---

Full CSS variable values for the dark KKBOX theme. To restore, replace `src/index.css` @theme block and revert component color classes.

**Why:** User requested the theme be saved before switching to a new light/white theme inspired by the physical device (white pedal with knobs).

**How to apply:** Use these values when the user wants to switch back to the dark theme.

## @theme variables

```css
/* KKBOX palette */
--color-brand-cyan:        #00AEDF;
--color-brand-cyan-light:  #33BFE5;
--color-brand-lime:        #C5CC13;
--color-brand-lime-light:  #D4DA3A;
--color-brand-mint:        #2DEBAE;
--color-brand-mint-light:  #5DF1C0;
--color-brand-orange:      #FBB040;
--color-brand-orange-light:#FCC068;
--color-brand-pink:        #EE2B74;
--color-brand-pink-light:  #F25590;

/* Surfaces (pure black foundation) */
--color-surface-0: #000000;
--color-surface-1: #0a0a0a;
--color-surface-2: #141414;
--color-surface-3: #1e1e1e;
--color-surface-4: #2a2a2a;
```

## Component color notes

- N1 = brand-cyan, N2 = brand-mint, N3 = brand-orange
- brand-lime = default active button bg, "Stop Preview" button, "▶ playing" text, About Sub headings
- brand-pink = REC danger button (keep in new theme)
- brand-mint = PLAY success button (keep in new theme)
- html/body: `background: #000000; color: #ffffff`
- All text uses `text-white/XX` opacity variants
- All borders use `border-white/XX` opacity variants
- Scrollbar thumb: #1e1e1e, hover: rgba(0,174,223,0.4)

## Canvas NOTE_COLORS (RGB tuples)
- N1 cyan:   [0,   174, 223]
- N2 mint:   [45,  235, 174]
- N3 orange: [251, 176,  64]
