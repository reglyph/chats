import type { Meta, StoryObj } from '@storybook/react-vite';
import { Image, type ImageProps } from '../index.js';

const meta = {
  title: 'Components/Image',
  component: Image,
  args: {
    src: new URL('./landscape.svg', import.meta.url).href,
    alt: 'Sun over mountain peaks',
  },
} satisfies Meta<typeof Image>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const variants = ['rounded', 'circle', 'square', 'inherit'] as const;

function renderVariants(args: ImageProps) {
  function renderVariant(variant: (typeof variants)[number]) {
    return (
      <div
        key={variant}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          borderRadius: 16,
        }}
      >
        <Image {...args} variant={variant} />
        <span>{variant}</span>
      </div>
    );
  }

  const images = variants.map(renderVariant);

  return <div style={{ display: 'grid', gap: 8 }}>{images}</div>;
}

export const AllVariants: Story = {
  render: renderVariants,
  parameters: {
    controls: {
      disable: true,
    },
  },
};
