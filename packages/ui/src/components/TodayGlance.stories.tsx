import type { Meta, StoryObj } from '@storybook/react';
import { TodayGlance } from './TodayGlance';

const meta: Meta<typeof TodayGlance> = {
  title: 'Surfaces/TodayGlance',
  component: TodayGlance,
};

export default meta;
type Story = StoryObj<typeof TodayGlance>;

export const PopupLight: Story = {
  args: {
    likelyWaterMl: 12,
    highWaterMl: 28,
    energyWh: 1.33,
    carbonGrams: 2,
    state: 'active',
    theme: 'light',
    onSeeWeek: () => {},
  },
};

export const PopupDark: Story = {
  args: {
    likelyWaterMl: 12,
    highWaterMl: 28,
    energyWh: 1.33,
    carbonGrams: 2,
    state: 'active',
    theme: 'dark',
    onSeeWeek: () => {},
  },
};

export const Empty: Story = {
  args: {
    likelyWaterMl: 0,
    energyWh: 0,
    carbonGrams: 0,
    state: 'empty',
  },
};

export const SiteChanged: Story = {
  args: {
    likelyWaterMl: 12,
    highWaterMl: 28,
    energyWh: 1.33,
    carbonGrams: 2,
    state: 'error',
  },
};
