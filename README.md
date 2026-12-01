# @reglyph/chats

Composable React chat components. The development branch currently includes
[Image](src/components/Image/README.md). The published 0.2.0 API is covered by
the [migration fixture](scripts/package/legacy.tsx).

## Local preview

```sh
npm ci
npm run build
```

Open [examples/plain-html/index.html](examples/plain-html/index.html) and
select **Support**. The preview tests loading and closing a panel. It has no
message history, chat service or authentication.

To try it on another page, serve `dist/widget.js` from that site and add
one classic script.

```html
<script defer src="/widget.js" data-widget-id="store"></script>
```

For React applications, run `npm pack` after building, then install the
resulting archive in a Vite project with React and React DOM. Use the same
version of both packages. The tested pairs are 18.3.1 and 19.1.0.

```tsx
import { Image } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

export function Avatar() {
  return <Image alt="Support" src="/support.png" variant="circle" />;
}
```

The development package is private while the public API is being restored.
The [delivery decision](docs/decisions/0001-m0-delivery.md) describes the
two builds and compatibility requirements.

See [Contributing](CONTRIBUTING.md) to run Storybook and the checks.
