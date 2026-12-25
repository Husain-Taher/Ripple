import type { Meta, StoryObj } from '@storybook/react';
import { Lamp } from './Lamp';

const meta: Meta<typeof Lamp> = {
  title: 'Signature/Lamp',
  component: Lamp,
  argTypes: {
    state: {
      control: 'select',
      options: ['active', 'empty', 'loading', 'paused', 'error'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof Lamp>;

export const ActiveMedian: Story = {
  args: { energyWh: 0.33, state: 'active' },
};

export const ActiveHeavyDay: Story = {
  args: { energyWh: 2.9, state: 'active' },
};

export const Empty: Story = {
  args: { energyWh: 0, state: 'empty' },
};

export const Loading: Story = {
  args: { energyWh: 0, state: 'loading' },
};

export const Paused: Story = {
  args: { energyWh: 1.3, state: 'paused' },
};

export const SiteChangedError: Story = {
  args: { energyWh: 1.3, state: 'error' },
};
