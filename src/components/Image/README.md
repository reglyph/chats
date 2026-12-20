# Image

Displays an image with a fixed size, corner shape and loading priority.

## Usage

```tsx
import { Image } from '@reglyph/chats';

<Image
  src="/mountains.jpg"
  alt="Sunrise over the mountains"
  width={240}
  height={160}
/>;
```

Use `alt=""` for decoration. For a circle, set equal dimensions and `variant="circle"`.

## API Reference

The ref and native image attributes go to `<img>`. Inline `style` overrides the corresponding size props.

| Prop        | Type                                             | Default      | Description                      |
| ----------- | ------------------------------------------------ | ------------ | -------------------------------- |
| `src`       | `string`                                         | —            | Image URL.                       |
| `alt`       | `string`                                         | **Required** | Text alternative for the image.  |
| `width`     | `number \| string`                               | `"100px"`    | Width in pixels or CSS units.    |
| `height`    | `number \| string`                               | `"100px"`    | Height in pixels or CSS units.   |
| `variant`   | `"rounded" \| "circle" \| "square" \| "inherit"` | `"rounded"`  | Corner shape.                    |
| `priority`  | `boolean`                                        | `false`      | Forces eager loading.            |
| `loading`   | `"lazy" \| "eager"`                              | `"lazy"`     | Browser loading strategy.        |
| `decoding`  | `"auto" \| "sync" \| "async"`                    | `"auto"`     | Browser decoding hint.           |
| `onError`   | `ReactEventHandler<HTMLImageElement>`            | —            | Runs if the image fails to load. |
| `className` | `string`                                         | —            | Extra classes on the image.      |
