import * as React from 'react';
import { chatInput } from '../../../chat-input/chat-input.js';

export function Thumbnail({
  src,
  file,
  onError,
}: {
  src?: string;
  file?: File;
  onError: () => void;
}) {
  const image = React.useRef<HTMLImageElement>(null);

  React.useEffect(() => {
    if (!file || !image.current || !URL.createObjectURL) return;

    const url = URL.createObjectURL(file);

    image.current.src = url;

    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <img
      ref={image}
      className={chatInput('thumbnail')}
      src={src}
      width="40"
      height="40"
      alt=""
      referrerPolicy="no-referrer"
      onError={onError}
    />
  );
}
