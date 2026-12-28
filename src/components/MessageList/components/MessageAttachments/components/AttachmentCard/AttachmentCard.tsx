import { FileBadge } from '../../../../../../shared/attachments/components/FileBadge/FileBadge.js';
import { message } from '../../../../../../shared/bem/blocks/message.js';
import type { Attachment } from '../../../../../../types/index.js';

interface AttachmentCardProps {
  file: Attachment;
  size: string;
  openLabel: string;
  unavailable: string;
  downloadLabel: string;
}

import { Download } from '../Download/Download.js';

export function AttachmentCard({
  file,
  size,
  openLabel,
  unavailable,
  downloadLabel,
}: AttachmentCardProps) {
  const { name, url } = file;

  return (
    <div className={message('attachment')}>
      <FileBadge name={name} />
      <div className={message('file-info')}>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${openLabel} ${name}`}
            title={name}
          >
            <bdi>{name}</bdi>
          </a>
        ) : (
          <bdi title={name}>{name}</bdi>
        )}
        <span>{size}</span>
        {!url && (
          <>
            {' '}
            · <span>{unavailable}</span>
          </>
        )}
      </div>
      <Download file={file} label={downloadLabel} />
    </div>
  );
}
