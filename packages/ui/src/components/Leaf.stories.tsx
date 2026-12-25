import type { Meta, StoryObj } from '@storybook/react';
import { Leaf } from './Leaf';

const meta: Meta<typeof Leaf> = {
  title: 'Signature/Leaf',
  component: Leaf,
  argTypes: {
    state: {
      control: 'select',
      options: ['active', 'empty', 'loading', 'paused', 'error'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof Leaf>;

export const ActiveLight: Story = {
  args: { carbonGrams: 2, state: 'active' },
};

export const ActiveFull: Story = {
  args: { carbonGrams: 24, state: 'active' },
};

export const Empty: Story = {
  args: { carbonGrams: 0, state: 'empty' },
};

export const Loading: Story = {
  args: { carbonGrams: 0, state: 'loading' },
};

export const Paused: Story = {
  args: { carbonGrams: 5, state: 'paused' },
};

export const SiteChangedError: Story = {
  args: { carbonGrams: 5, state: 'error' },
};
