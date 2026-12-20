# Avatar

Shows a profile photo or initials when the photo is missing or fails to load.

## Usage

```tsx
import { Avatar } from '@reglyph/chats';

<Avatar name="Ari Kim" src="/ari.jpg" size={48} />;
```

Use `decorative` when the same name is visible next to the avatar.

## API Reference

The ref and native attributes go to the outer `<span>`. The image handles `onError`.

| Prop         | Type                                  | Default      | Description                                                 |
| ------------ | ------------------------------------- | ------------ | ----------------------------------------------------------- |
| `name`       | `string`                              | **Required** | Accessible name and source of initials.                     |
| `src`        | `string`                              | —            | Photo URL. Changing it starts a fresh load.                 |
| `fallback`   | `ReactNode`                           | Initials     | Content shown without a photo.                              |
| `size`       | `number \| string`                    | CSS variable | Width and height. The default `--rg-avatar-size` is `40px`. |
| `variant`    | `"circle" \| "rounded" \| "square"`   | `"circle"`   | Corner shape.                                               |
| `decorative` | `boolean`                             | `false`      | Hides the avatar from assistive technology.                 |
| `onError`    | `ReactEventHandler<HTMLImageElement>` | —            | Call `preventDefault()` to suppress the fallback.           |
