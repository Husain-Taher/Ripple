// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../App';

afterEach(() => {
  cleanup();
  if (typeof localStorage?.clear === 'function') localStorage.clear();
});

describe('Unified Ripple app', () => {
  it('simulates a reply drop and switches across sidebar views', () => {
    render(<App />);
    expect(screen.getByText('Today at a glance')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Watch a reply drop' }));
    expect(screen.getByText('Water · teaspoon')).toBeTruthy();
    expect(screen.getByText('2 min')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Extension' }));
    expect(screen.getByText('Browser Extension')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Deploy Frame' }));
    expect(screen.getByText('Choose a deploy frame')).toBeTruthy();
  });
});
