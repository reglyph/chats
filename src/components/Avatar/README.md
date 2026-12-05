# Avatar

Use an avatar beside a message or in a conversation header. When the same name is visible next to the avatar, pass `decorative` to avoid announcing it twice.

```jsx
import { Avatar } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

export function Contact({ name, photoUrl }) {
  return (
    <div>
      <Avatar name={name} src={photoUrl} decorative />
      <span>{name}</span>
    </div>
  );
}
```

## Properties

| Name         | Type                                        | Behavior                                                                                                                                                          |
| ------------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`       | `string`                                    | Required. Supplies the accessible name and the initials of the first and last words. A blank name hides the avatar from assistive technology and defaults to `?`. |
| `src`        | `string`                                    | The shared `Image` component loads the picture. Changing the URL starts a fresh attempt.                                                                          |
| `fallback`   | `React.ReactNode`                           | Replaces the initials when the URL is missing, blank or fails to load.                                                                                            |
| `size`       | `number` or `string`                        | Sets both dimensions in pixels or CSS units. Defaults to `--rg-avatar-size` or `40px`.                                                                            |
| `variant`    | `circle`, `rounded` or `square`             | Defaults to `circle`.                                                                                                                                             |
| `decorative` | `boolean`                                   | Hides the avatar from assistive technology. Defaults to `false`.                                                                                                  |
| `onError`    | `React.ReactEventHandler<HTMLImageElement>` | Runs before the fallback appears. Call `event.preventDefault()` to keep the image in place.                                                                       |

The root `span` accepts a ref, `className`, `style` and native attributes. Its `style.width` and `style.height` take precedence over `size`. Keep the fallback non-interactive.
