import * as React from 'react';
import { PhotoViewer } from './components/PhotoViewer/PhotoViewer.js';
import type {
  ChatMessage,
  MessageListLabels,
  MessageListProps,
} from '../../types/common.js';
import type { Attachment } from '../../../../types/index.js';
import { Photo } from './components/PhotoViewer/Photo.js';
import { AttachmentCard } from './components/AttachmentCard/AttachmentCard.js';
import { message as bubble } from '../../../../shared/bem/blocks/message.js';
import { mosaic } from './utils/mosaic.js';

interface Props {
  message: ChatMessage;
  labels: Required<MessageListLabels>;
  formatFileSize: (bytes: number) => string;
  render?: MessageListProps['renderAttachment'];
}

export const MessageAttachments = React.memo(function MessageAttachments({
  message,
  labels,
  formatFileSize,
  render,
}: Props) {
  const files =
    message.attachments ?? (message.attachment ? [message.attachment] : []);
  const [dimensions, setDimensions] = React.useState(
    () => new Map<string, number>(),
  );

  function setRatio(url: string, ratio: number) {
    setDimensions((prev) =>
      prev.get(url) === ratio ? prev : new Map(prev).set(url, ratio),
    );
  }

  const images: Attachment[] = [];
  const documents: Attachment[] = [];

  for (const file of files) {
    if (file.kind === 'image' && file.url && dimensions.get(file.url) !== 0)
      images.push(file);
    else documents.push(file);
  }

  const tiles = images
    .map((file) => ({
      file,
      node: custom(
        file,
        <Photo
          file={file}
          size={formatFileSize(file.size)}
          labels={labels}
          single={images.length === 1}
          onRatio={setRatio}
        />,
      ),
    }))
    .filter(({ node }) => node != null && typeof node !== 'boolean');
  const photos = tiles.map(({ file }) => file);
  const album = photos.length > 1;
  const layout = album
    ? mosaic(photos.map((file) => dimensions.get(file.url!) ?? 1))
    : undefined;

  function custom(attachment: Attachment, defaultNode: React.ReactNode) {
    return render ? render({ message, attachment, defaultNode }) : defaultNode;
  }

  return (
    <PhotoViewer
      photos={photos}
      labels={labels}
      formatFileSize={formatFileSize}
    >
      {photos.length > 0 && (
        <div className={bubble('media', { album })} style={layout?.style}>
          {tiles.map(({ file, node }, index) => (
            <div
              key={file.id}
              className={bubble('tile')}
              style={layout?.cells[index]}
            >
              {node}
            </div>
          ))}
        </div>
      )}
      {documents.map((file) => (
        <React.Fragment key={file.id}>
          {custom(
            file,
            <>
              {file.url && dimensions.get(file.url) === 0 && (
                <span>{labels.previewUnavailable}</span>
              )}
              <AttachmentCard
                file={file}
                size={formatFileSize(file.size)}
                openLabel={labels.openFile}
                unavailable={labels.fileUnavailable}
                downloadLabel={labels.downloadFile}
              />
            </>,
          )}
        </React.Fragment>
      ))}
    </PhotoViewer>
  );
});
