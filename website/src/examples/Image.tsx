import { Image, type ImageProps } from '@reglyph/chats';

export default function Landscape({
  variant = 'rounded',
}: Pick<ImageProps, 'variant'>) {
  return (
    <div
      style={{ borderRadius: 22, display: 'flex', justifyContent: 'center' }}
    >
      {/* Serve the sample SVG from public/demos or use your own image. */}
      <Image
        src="/demos/landscape.svg"
        alt="Sun over mountain peaks"
        variant={variant}
      />
    </div>
  );
}
