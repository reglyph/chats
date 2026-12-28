import * as React from 'react';
import { message as bubble } from '../../../../../../shared/bem/blocks/message.js';
import type { Attachment } from '../../../../../../types/index.js';
import type { MessageListLabels } from '../../../../types/common.js';
import { Download } from '../Download/Download.js';
import { OpenPhoto } from './OpenPhoto.js';

interface PhotoProps {
  file: Attachment;
  labels: Required<MessageListLabels>;
  size: string;
  single: boolean;
  onRatio: (url: string, ratio: number) => void;
}

export function Photo({ file, labels, size, single, onRatio }: PhotoProps) {
  const open = React.useContext(OpenPhoto);

  return (
    <>
      <a
        href={file.url}
        target="_blank"
        rel="noopener noreferrer"
        className={bubble('photo')}
        title={file.name + ' · ' + size}
        aria-label={labels.openFile + ' ' + file.name}
        aria-haspopup="dialog"
        onClick={(event) => {
          if (
            !open ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey
          )
            return;

          event.preventDefault();
          open({ id: file.id, anchor: event.currentTarget });
        }}
      >
        <img
          className={bubble('preview')}
          width="320"
          height="240"
          src={file.url}
          alt={file.alt || file.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={({ currentTarget: img }) => {
            if (img.naturalHeight) {
              const ratio = img.naturalWidth / img.naturalHeight;

              onRatio(file.url!, ratio);
            }
          }}
          onError={() => onRatio(file.url!, 0)}
        />
      </a>
      {single && (
        <div className={bubble('image-info')}>
          <bdi title={file.name}>{file.name}</bdi>
          <span>{size}</span>
          <Download file={file} label={labels.downloadFile} />
        </div>
      )}
    </>
  );
}
