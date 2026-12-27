---
title: CSS variables
description: Look up light and dark color values, typography, spacing and component sizing defaults.
---

Apply overrides to the element with `data-rg-theme`. A class on [ChatContainer](/components/chat-container/) works well for a reusable preset. Defining the same variables only on an ancestor such as `:root` lets the container's own values take precedence.

For example, use the following rules with `<ChatContainer className="orders">`.

```css title="orders.css"
.orders {
  --rg-accent: #171717;
  --rg-on-accent: #fff;
  --rg-radius-message: 14px;
  --rg-message-max-width: 72%;
}

.orders[data-rg-theme='dark'] {
  --rg-accent: #f4f4f4;
  --rg-on-accent: #050505;
}
```

For Tailwind, keep these overrides outside `@layer base` when the package
stylesheet is unlayered. See the [shadcn/ui example](/customization/shadcn/)
for a working mapping and a custom button.

## Colors

| Variable             | Light     | Dark      | Used for                          |
| -------------------- | --------- | --------- | --------------------------------- |
| `--rg-surface`       | `#fff`    | `#15171d` | Chat background                   |
| `--rg-surface-muted` | `#f3f4f6` | `#242833` | Incoming messages and input field |
| `--rg-text`          | `#191d28` | `#f3f4f8` | Primary text                      |
| `--rg-text-muted`    | `#596170` | `#b6bfce` | Captions and placeholder text     |
| `--rg-accent`        | `#3755cf` | `#a9bbff` | Outgoing messages and send button |
| `--rg-on-accent`     | `#fff`    | `#101831` | Text and icons on the accent      |
| `--rg-danger`        | `#b42338` | `#ff98a7` | Input errors                      |
| `--rg-border`        | `#d7dbe3` | `#424856` | Dividers                          |

Clicking a field or using `autoFocus` on [ChatInput](/components/chat-input/)
shows the caret. Keyboard navigation adds a thin underline. When customizing
the fields, use `:focus-visible:not([data-rg-pointer], [data-rg-autofocus])`
to keep that distinction.
Buttons use an inset shadow for keyboard focus. Forced colors mode uses
the system highlight outline.

## Layout

| Variable                      | Default                                                                                         | Effect                                            |
| ----------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `--rg-spacing-base`           | `2px`                                                                                           | Multiplier for spacing values                     |
| `--rg-message-gap`            | `var(--rg-spacing-4)`                                                                           | Gap within a group, initially 8px                 |
| `--rg-group-gap`              | `var(--rg-spacing-8)`                                                                           | Gap between groups, initially 16px                |
| `--rg-message-max-width`      | `80%`                                                                                           | Maximum bubble width                              |
| `--rg-message-duration`       | `180ms`                                                                                         | Duration of new message animations                |
| `--rg-input-disabled-opacity` | `0.48`                                                                                          | Opacity of a disabled composer                    |
| `--rg-radius-message`         | `8px`                                                                                           | Bubble corner radius                              |
| `--rg-radius-input`           | `8px`                                                                                           | Input and send button corners                     |
| `--rg-icon-size`              | `20px`                                                                                          | Built-in send icon                                |
| `--rg-avatar-size`            | `40px`                                                                                          | Avatar size when the `size` prop is omitted       |
| `--rg-media-width`            | `240px` for unsized media, `300px` for a file card, `316px` for one image, `332px` for an album | Preferred media width, limited by available space |
| `--rg-media-ratio`            | `4 / 3`                                                                                         | Reserved aspect ratio for unsized media           |
| `--rg-scrollbar-width`        | `5px`                                                                                           | Width of the overlay track and thumb              |
| `--rg-scrollbar-inset`        | `3px`                                                                                           | Gap at the right edge and both ends               |
| `--rg-scrollbar-radius`       | `999px`                                                                                         | Track and thumb corner radius                     |
| `--rg-scrollbar-min-size`     | `28px`                                                                                          | Minimum thumb height                              |
| `--rg-scrollbar-thumb`        | Text color at 30% opacity                                                                       | Thumb color                                       |
| `--rg-scrollbar-thumb-hover`  | Custom thumb color or text color at 50% opacity                                                 | Thumb color on hover and drag                     |
| `--rg-scrollbar-track`        | `transparent`                                                                                   | Scrollbar track color                             |

`--rg-spacing-0` through `--rg-spacing-10` multiply the base by their numeric suffix. `--rg-spacing-half` uses half the base. Adjust the two gap variables directly if you want to change message spacing while keeping the rest of the layout intact.

## Avatars and presence

| Variable                  | Default                | Effect                           |
| ------------------------- | ---------------------- | -------------------------------- |
| `--rg-avatar-group-size`  | `32px`                 | Size of each avatar in a group   |
| `--rg-avatar-overlap`     | `8px`                  | Overlap between adjacent avatars |
| `--rg-dialog-avatar-size` | `36px`                 | Avatar size in a dialog card     |
| `--rg-status-size`        | `10px`                 | Presence indicator diameter      |
| `--rg-status-online`      | `#14865c`              | Online indicator                 |
| `--rg-status-offline`     | `var(--rg-text-muted)` | Offline ring                     |
| `--rg-status-dnd`         | `var(--rg-danger)`     | Do not disturb indicator         |

## Support panel

Apply these variables to [SupportWidget](/components/support-widget/) or
the [standalone widget host](/html-widget/configuration/#match-your-colors).
The panel shrinks to fit the available space. For a regular chat embedded
in a page, set `height` on [ChatContainer](/components/chat-container/).

| Variable                    | Default                                                      | Effect                                                                                                       |
| --------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `--rg-widget-width`         | `360px`                                                      | Preferred panel width                                                                                        |
| `--rg-widget-height`        | `500px`                                                      | Preferred panel height                                                                                       |
| `--rg-widget-radius`        | `16px`                                                       | Panel corner radius                                                                                          |
| `--rg-widget-launcher-size` | `52px`                                                       | Minimum launcher size                                                                                        |
| `--rg-widget-inset`         | `6px` to `16px`                                              | Space at the screen edges, `16px` when embedded                                                              |
| `--rg-widget-gap`           | `4px` to `12px`                                              | Gap between launcher and panel, `12px` when embedded                                                         |
| `--rg-widget-shadow`        | `0 6px 24px rgb(0 0 0 / 12%)`                                | Panel shadow                                                                                                 |
| `--rg-widget-z-index`       | `10` inside the React panel, `1000` for the standalone stack | Set on the [document root](/html-widget/configuration/#match-your-colors) to position all standalone widgets |

## Typography

| Variable                     | Default                            |
| ---------------------------- | ---------------------------------- |
| `--rg-font-family-sans`      | `'Manrope', system-ui, sans-serif` |
| `--rg-font-family-monospace` | `ui-monospace, monospace`          |
| `--rg-font-size-body`        | `14px`                             |
| `--rg-line-height-body`      | `1.25`                             |
| `--rg-font-size-caption`     | `12px`                             |
| `--rg-line-height-caption`   | `1.33`                             |

The package loads no fonts. Supply Manrope in your app or set `--rg-font-family-sans` to your own stack. To change only the header, set `--rg-text-header-font-family`.
