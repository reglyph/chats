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

| Attribute        | Meaning                                                                                                                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-widget-id` | Required for automatic mounting. Use 1–64 ASCII letters, digits, underscores or hyphens. Surrounding whitespace is trimmed.                                                                               |
| `data-api`       | Required for automatic mounting. Use a relative path on your site or an HTTPS base URL. HTTP is accepted only for `localhost`, `127.0.0.1` and `[::1]`. Omit query parameters, credentials and fragments. |
| `data-auto`      | Defaults to `true`. Set `false` to register the [JavaScript API](/html-widget/javascript-api/) without a launcher.                                                                                        |
| `data-theme`     | `light` (default) or `dark`.                                                                                                                                                                              |
| `data-locale`    | BCP 47 locale used for dates and times, default `en-GB`.                                                                                                                                                  |
| `data-labels`    | JSON object of plain strings. Supply translated labels separately from the locale.                                                                                                                        |

See the [label defaults](https://github.com/reglyph/chats/blob/master/src/widget/constants/labels.ts)
and the exported `WidgetLabels` type for all keys. Keep `{count}` in unread
and limit messages, `{author}` in `replyingTo` and `{size}` in file limits.
Use `unreadOne` and `fileLimit` for singular forms. Translate the optional
`duplicateFile`, `loadFile` and `editMessage` actions too. Values must be
nonblank plain text. Unknown keys, angle brackets and values starting
with `function(` (even with spaces before the parenthesis) are rejected.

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
  --rg-accent: #171717;
  --rg-on-accent: #fff;
  --rg-widget-width: 380px;
}

[data-rg-widget='store']::part(send) {
  border-radius: 6px;
}
```

The standalone widget places all launchers in a fixed stack with a default
`z-index` of `1000`. To move it above your site header, set the variable on
the document root. Setting it on one widget host affects only that widget
inside the stack.

```css
:root {
  --rg-widget-z-index: 1800;
}
```

## Site and API policies

Use HTTPS for the page itself, even if the API already uses HTTPS.
[Verify the first send](/html-widget/installation/#verify-the-result) on
the page where the widget will run.

For a nonce-based Content Security Policy, generate a fresh nonce per
response. Permit it in both `script-src` and `style-src` and set `nonce`
on the first widget script. The widget copies that nonce to its shadow
stylesheets. [Loading on click](/html-widget/events/#detect-script-loading)
requires passing the nonce to the dynamically created script too.
Allow the API under `connect-src` and `blob:` under `img-src` for file
previews. Keep the rest of the site's policy intact.

The [built-in HTTP adapter](/html-widget/http-api/)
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
| History loads but sending fails before any POST        | Check `window.isSecureContext` and `crypto.randomUUID` on the host page.                                                                                 |
| Connection fails                                       | Check `connect-src`, CORS preflight and the session response. The host can inspect browser network errors even when the widget cannot read the response. |
