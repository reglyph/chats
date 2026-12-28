import { useEffect, useRef } from 'react';
import type { ChatClient } from '../../../client/index.js';
import type { Attachment } from '../../../types/index.js';
import { formatFileSize } from '../../../shared/attachments/utils/file.js';

interface Props {
  client: ChatClient;
  file: Attachment;
  preview: boolean;
  label: string;
  focusDownload(button: HTMLButtonElement, id: string): void;
}

export function FileRequest({
  client,
  file,
  preview,
  label,
  focusDownload,
}: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const { id, name, size } = file;

  useEffect(() => {
    const node = button.current;

    if (!preview || !node || typeof IntersectionObserver === 'undefined')
      return;

    let active = true;
    let cancel: (() => void) | undefined;
    const visible = () => active && node.isConnected && !document.hidden;
    const observer = new IntersectionObserver((entries) => {
      cancel?.();

      if (visible() && entries[entries.length - 1]?.isIntersecting)
        cancel = client.preview(id, visible);
    });

    observer.observe(node);

    return () => {
      active = false;
      cancel?.();
      observer.disconnect();
    };
  }, [client, id, preview]);

  return (
    <button
      ref={button}
      data-rg-download={id}
      type="button"
      className="rg-widget-action"
      onClick={(event) => {
        focusDownload(event.currentTarget, id);
        client.download(id);
      }}
    >
      {label} <bdi>{name}</bdi> · {formatFileSize(size)}
    </button>
  );
}
