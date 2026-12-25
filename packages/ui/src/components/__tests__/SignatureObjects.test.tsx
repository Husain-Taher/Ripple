import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Glass, selectVessel } from '../Glass';
import { Lamp, energyWhToLedMinutes } from '../Lamp';
import { Leaf } from '../Leaf';
import { TodayGlance } from '../TodayGlance';

afterEach(() => {
  cleanup();
});

describe('Ripple signature objects', () => {
  it('selects the right vessel along the vessel ladder', () => {
    expect(selectVessel(0.9).id).toBe('teaspoon');
    expect(selectVessel(12).id).toBe('small cup');
    expect(selectVessel(140).id).toBe('glass');
    expect(selectVessel(650).id).toBe('bottle');
    expect(selectVessel(1450)).toMatchObject({ id: 'several bottles', bottleCount: 2 });
  });

  it('converts Wh to 10 W LED minutes accurately', () => {
    expect(energyWhToLedMinutes(0)).toBe(0);
    expect(energyWhToLedMinutes(0.33)).toBe(2);
    expect(energyWhToLedMinutes(2.9)).toBe(17);
  });

  it('renders Glass with likely and high range aria-label and vessel name', () => {
    render(<Glass likelyMl={12} highMl={28} />);
    expect(
      screen.getByLabelText('Water: likely 12 mL, could be 28 mL, shown in a small cup'),
    ).toBeTruthy();
    expect(screen.getByText('12 mL')).toBeTruthy();
    expect(screen.getByText('Water · small cup')).toBeTruthy();
  });

  it('renders Lamp with 10 W LED minutes', () => {
    render(<Lamp energyWh={0.33} />);
    expect(
      screen.getByLabelText('Energy: enough to light a 10 watt LED bulb for 2 minutes'),
    ).toBeTruthy();
    expect(screen.getByText('2 min')).toBeTruthy();
  });

  it('renders Leaf with carbon label', () => {
    render(<Leaf carbonGrams={2} />);
    expect(screen.getByLabelText('Carbon: likely 2 g')).toBeTruthy();
    expect(screen.getByText('2 g')).toBeTruthy();
  });

  it('renders all required states cleanly in TodayGlance', () => {
    const { rerender } = render(
      <TodayGlance likelyWaterMl={0} energyWh={0} carbonGrams={0} state="empty" />,
    );
    expect(screen.getByText('No AI replies recorded today yet.')).toBeTruthy();

    rerender(<TodayGlance likelyWaterMl={0} energyWh={0} carbonGrams={0} state="paused" />);
    expect(screen.getByText('Tracking is paused. Resume anytime.')).toBeTruthy();

    rerender(<TodayGlance likelyWaterMl={0} energyWh={0} carbonGrams={0} state="error" />);
    expect(
      screen.getByText('This AI site changed, so Ripple cannot read replies right now.'),
    ).toBeTruthy();
  });
});
