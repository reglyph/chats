import type { Meta, StoryObj } from '@storybook/react-vite';
import { Image } from '../Image';
import '../image/image.scss';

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

export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 8 }}>
      {variants.map((variant) => (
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
      ))}
    </div>
  ),
  parameters: {
    controls: {
      disable: true,
    },
  },
};
