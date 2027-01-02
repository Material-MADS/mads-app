import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { InfoSign } from './InfoSign';

const sign = () => screen.getByText('ⓘ');

it('explains what is beside it', async () => {
  const view = render(<InfoSign content="text" />);
  expect(sign().style.fontSize).toBe('14px');
  fireEvent.click(sign());
  const popup = (await screen.findByText('text')).parentNode;
  expect(popup.classList).toContain('small');
  view.unmount();
});

it('can have a page with more', () => {
  const view = render(
    <InfoSign href="https://example.com/">
      <p>text</p>
    </InfoSign>
  );
  const link = screen.getByRole('link', { name: 'ⓘ' });
  expect(link.getAttribute('href')).toBe('https://example.com/');
  expect(link.getAttribute('target')).toBe('_blank');
  fireEvent.click(link.parentNode);
  expect(screen.getByText('text')).toBeTruthy();
  view.unmount();
});
