# Image

```jsx
import { Image } from '@reglyph/chats';
import '@reglyph/chats/styles.css';
```

## Description

`Image` is a reusable React component, similar to default `<img>` tag, but with styling and more convenient height/width
attributes.

## Properties

`Image` forwards a ref to the underlying `<img>` and accepts native image attributes.

| Name      | Description                     |                    Type                     |  Default  |
| :-------- | :------------------------------ | :-----------------------------------------: | :-------: |
| src       | Path to the file                |                  `string`                   |           |
| alt       | Required `alt` attribute        |                  `string`                   |           |
| loading   | Loading strategy                |               `eager` `lazy`                |  `lazy`   |
| priority  | Overrides loading with eager    |                  `boolean`                  |  `false`  |
| decoding  | Browser decoding hint           |            `auto` `async` `sync`            |  `auto`   |
| variant   | Corner treatment                |    `rounded` `circle` `square` `inherit`    | `rounded` |
| onError   | Called when an image fails      | `React.ReactEventHandler<HTMLImageElement>` |           |
| height    | Optional height value           |              `number` `string`              |  `100px`  |
| width     | Optional width value            |              `number` `string`              |  `100px`  |
| className | Optional HTML `class` attribute |                  `string`                   |           |
