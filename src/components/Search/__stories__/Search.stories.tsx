import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';
import { Search, type SearchProps } from '../index.js';

function Example(props: SearchProps) {
  const [value, setValue] = useState(props.value);
  return (
    <div style={{ maxInlineSize: 320 }}>
      <Search
        {...props}
        value={value}
        onValueChange={(next) => {
          props.onValueChange(next);
          setValue(next);
        }}
      />
    </div>
  );
}

const meta = {
  title: 'Components/Search',
  component: Search,
  args: { value: '', onValueChange: fn() },
  render: (args) => <Example key={args.value} {...args} />,
} satisfies Meta<typeof Search>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Custom: Story = {
  args: {
    value: 'Taylor',
    placeholder: 'Filter contacts',
    clearLabel: 'Reset filter',
    icon: null,
  },
};
export const Error: Story = {
  args: { value: 'Alex', error: 'Could not load contacts.' },
};
