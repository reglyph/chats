import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Image, type ImageProps } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

const imageProps: ImageProps = {
  alt: 'Support',
  src: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
  variant: 'circle',
};

export function Consumer() {
  const [visible, setVisible] = useState(true);

  return (
    <>
      <button type="button" onClick={() => setVisible(!visible)}>
        Toggle image
      </button>
      {visible && <Image {...imageProps} />}
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Consumer />);
