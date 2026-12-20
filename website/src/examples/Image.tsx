import { Image, type ImageProps } from '@reglyph/chats';

export default function Landscape({ variant }: Pick<ImageProps, 'variant'>) {
  return (
    <div
      style={{ borderRadius: 22, display: 'flex', justifyContent: 'center' }}
    >
      <Image
        src="/demos/landscape.svg"
        alt="Sun over mountain peaks"
        variant={variant}
      />
    </div>
  );
}
