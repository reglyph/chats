---
title: Configuration
description: Choose widget IDs, run multiple previews and customize the launcher from your own CSS.
---

Each script tag names one panel with `data-widget-id`. Choose a stable, nonempty ID. The script trims surrounding whitespace and uses the result as the key for [JavaScript controls](/html-widget/javascript-api/).

## Multiple panels

```html
<script defer src="/widget.js" data-widget-id="store"></script>
<script defer src="/widget.js" data-widget-id="billing"></script>
```

The two panels share a fixed stack in the bottom end corner of the page. Each has its own open state. Repeating an ID leaves the existing panel in place. Both buttons currently read **Support**, so a single instance is usually easier for visitors to use.

## Match your colors

The script creates a host element with a `data-rg-widget` attribute for each ID. Target that element with CSS custom properties to style just one panel.

```css
[data-rg-widget='store'] {
  --rg-accent: #046452;
  --rg-on-accent: #fff;
  --rg-surface: #f5fffb;
  --rg-text: #10332d;
  --rg-border: #b7d8ce;
}

[data-rg-widget='store']::part(launcher) {
  border-radius: 12px;
}
```

The buttons and panel live in a shadow root. Page selectors such as `button` do not reach them directly. The preview exposes `launcher`, `panel` and `close` as CSS parts. The keyboard focus indicator uses the button text color. Check its contrast against the button background.

## Troubleshooting

| Symptom                                 | What to check                                                                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `[ReglyphChats] Missing data-widget-id` | Supply an ID on the script itself. Empty or whitespace-only IDs are rejected.                                                  |
| `[ReglyphChats] Incompatible global`    | Check for another script using `window.ReglyphChats`. Use the same widget build for every instance on the page.                |
| One button instead of two               | Check that the IDs differ after trimming.                                                                                      |
| Panel appears without styles            | If the site uses a style nonce, supply the matching nonce on the script. The widget copies it to the style element it creates. |

The prototype has no script attributes for a server URL, a visitor identity or a custom button label. See [Support widget](/guides/support-widget/) for an application-controlled integration.
