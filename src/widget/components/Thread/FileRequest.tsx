import { useEffect, useRef } from 'react';
import type { ChatClient } from '../../../client/index.js';
import type { Attachment } from '../../../types/index.js';
import { formatFileSize } from '../../../shared/attachments/utils/file.js';

interface Props {
  client: ChatClient;
  file: Attachment;
  preview: boolean;
  label: string;
}

export function FileRequest({ client, file, preview, label }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const { id, name, size } = file;
  useEffect(() => {
    const node = button.current;
    if (!preview || !node || typeof IntersectionObserver === 'undefined')
      return;
    let active = true;
    const observer = new IntersectionObserver((entries) => {
      if (
        active &&
        node.isConnected &&
        !document.hidden &&
        entries[entries.length - 1]?.isIntersecting
      )
        client.download(id);
    });
    observer.observe(node);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [client, id, preview]);

  return (
    <button
      ref={button}
      type="button"
      className="rg-widget-action"
      onClick={() => client.download(id)}
    >
      {label} <bdi>{name}</bdi> · {formatFileSize(size)}
    </button>
  );
}
