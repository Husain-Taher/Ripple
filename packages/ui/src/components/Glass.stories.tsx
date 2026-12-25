import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Glass } from './Glass';

const meta: Meta<typeof Glass> = {
  title: 'Signature/Glass',
  component: Glass,
  argTypes: {
    state: {
      control: 'select',
      options: ['active', 'empty', 'loading', 'paused', 'error'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof Glass>;

export const TinyTeaspoon: Story = {
  args: { likelyMl: 0.9, highMl: 12, state: 'active' },
};

export const TypicalSmallCup: Story = {
  args: { likelyMl: 12, highMl: 28, state: 'active' },
};

export const GlassLevel: Story = {
  args: { likelyMl: 140, highMl: 220, state: 'active' },
};

export const HugeSeveralBottles: Story = {
  args: { likelyMl: 1450, highMl: 1900, state: 'active' },
};

export const InteractiveDrop: Story = {
  render: () => {
    const [drops, setDrops] = useState(0);
    const [likely, setLikely] = useState(2);
    const [high, setHigh] = useState(4);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16 }}>
        <Glass likelyMl={likely} highMl={high} dropTrigger={drops} />
        <button
          type="button"
          onClick={() => {
            setDrops((d) => d + 1);
            setLikely((v) => v + 2);
            setHigh((v) => v + 5);
          }}
          style={{
            padding: '8px 14px',
            borderRadius: 8,
            border: '1px solid var(--ripple-border)',
            background: 'var(--ripple-surface-elevated)',
            color: 'var(--ripple-ink)',
            cursor: 'pointer',
          }}
        >
          Simulate reply drop
        </button>
      </div>
    );
  },
};

export const Empty: Story = {
  args: { likelyMl: 0, highMl: 0, state: 'empty' },
};

export const Loading: Story = {
  args: { likelyMl: 0, state: 'loading' },
};

export const Paused: Story = {
  args: { likelyMl: 12, highMl: 28, state: 'paused' },
};

export const SiteChangedError: Story = {
  args: { likelyMl: 12, highMl: 28, state: 'error' },
};
