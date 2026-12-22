---
title: Configuration
description: Set the API, theme, locale, labels and page policies for each support widget.
---

Each tag reads its own settings from `document.currentScript`. Use a classic
script and load the same build for every instance on a page.

```html
<script
  defer
  src="/widget.js"
  data-widget-id="store"
  data-api="/api/support"
  data-theme="dark"
  data-locale="de-DE"
  data-labels='{"open":"Support öffnen","heading":"Bestellungen","send":"Senden"}'
></script>
```

| Attribute        | Meaning                                                                                                                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-widget-id` | Required for automatic mounting. Use 1–64 ASCII letters, digits, underscores or hyphens. Surrounding whitespace is trimmed.                                                                              |
| `data-api`       | Required for automatic mounting. Use a relative path on your site or an HTTPS base URL. Localhost and loopback addresses can use HTTP for development. Omit query parameters, credentials and fragments. |
| `data-auto`      | Defaults to `true`. Set `false` to register the [JavaScript API](/html-widget/javascript-api/) without a launcher.                                                                                       |
| `data-theme`     | `light` (default) or `dark`.                                                                                                                                                                             |
| `data-locale`    | BCP 47 locale used for dates and times, default `en-GB`.                                                                                                                                                 |
| `data-labels`    | JSON object of plain strings. Supply translated labels separately from the locale.                                                                                                                       |

See the [label defaults](https://github.com/reglyph/chats/blob/master/src/widget/labels.ts)
and the exported `WidgetLabels` type for all keys. Keep `{count}` in unread
and limit messages, `{author}` in `replyingTo` and `{size}` in file limits.
Use `unreadOne` and `fileLimit` for singular forms.

Repeated tags with the same ID and initial options reuse one handle. Use
a unique ID for a second conversation. The ID is public. Your server
must authenticate the visitor and authorize every message, quote and file.

## Match your colors

Apply [CSS variables](/customization/css-variables/) to one host. The
shadow root keeps page selectors out of the conversation. Use `::part()`
to style `launcher`, `panel`, `header`, `close`, `message`, `input`, `attach`
and `send`. Keep focus indicators visible in both themes.

```css
[data-rg-widget='store'] {
  --rg-accent: #046452;
  --rg-on-accent: #fff;
  --rg-widget-width: 380px;
}

[data-rg-widget='store']::part(send) {
  border-radius: 6px;
}
```

## Site and API policies

For a nonce-based Content Security Policy, generate a fresh nonce per
response. Permit it in both `script-src` and `style-src` and set `nonce`
on the script. The widget copies the script nonce to its shadow stylesheet.
Allow the API under `connect-src` and `blob:` under `img-src` for file
previews. Keep the rest of the site's policy intact.

The [standard adapter](https://github.com/reglyph/landing/blob/master/playground/demo/api/README.md#standalone-widget)
uses same-origin credentials for the initial session request and the issued
bearer token thereafter. For a separate origin, allow the page origin,
methods and headers on the API. Cross-origin requests omit cookies. Use
a [custom adapter](/html-widget/javascript-api/) for different authentication.
Keep tokens out of URLs, markup and logs. A shadow root isolates styles.
Scripts on the host page can still access its contents.

## Troubleshooting

| Symptom                                                | Check                                                                                                                                                    |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No global or launcher                                  | Check the script URL, HTTP response, `script-src` and [load events](/html-widget/events/).                                                               |
| `INVALID_WIDGET_ID`, `INVALID_API` or `INVALID_SOURCE` | Supply a valid ID and one source. Check the URL scheme and remove credentials and query parameters.                                                      |
| `INVALID_LABELS` or `INVALID_LOCALE`                   | Use JSON with known string keys and a valid locale.                                                                                                      |
| `INVALID_AUTO` or `INVALID_THEME`                      | Use the literal strings `true` or `false` for `data-auto` and `light` or `dark` for the theme.                                                           |
| `INVALID_OPTIONS` or `INVALID_APPEARANCE`              | Pass an object to `mount`. Only `theme`, `locale` and `labels` can change through `update`.                                                              |
| `INVALID_ADAPTER`                                      | Check the required functions and boolean `idempotentSend` in the [adapter contract](/html-widget/javascript-api/#connect-a-custom-api).                  |
| `INCOMPATIBLE_GLOBAL` or `INSTANCE_CONFLICT`           | Check for another script using the global or a different configuration for this ID.                                                                      |
| Panel has no styles                                    | Check the response nonce against `style-src`.                                                                                                            |
| Connection fails                                       | Check `connect-src`, CORS preflight and the session response. The host can inspect browser network errors even when the widget cannot read the response. |
