import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import Cadsies from './CadsiesVis';

afterEach(cleanup);

const saved = '<div class="draggable" id="object1">Label</div>';
const show = (options) =>
  render(
    <Cadsies
      id="v1"
      options={{ enableDemoSampleData: true, ws: '', ...options }}
    />
  ).container;

describe('Cadsies', () => {
  // The content of this area is saved with the workspace, so spaces added here
  // would become more each time it is opened.
  it('shows the saved content without adding to it', () => {
    const area = show({ ws: saved }).querySelector('#largerArea_v1');
    expect(area.innerHTML).toBe(saved);
  });

  it('adds no spaces around the text of a template', () => {
    const templates = [...show().querySelectorAll('[data-template-id]')];
    const texts = templates.map((template) => template.textContent);
    expect(texts.length).toBeGreaterThan(0);
    expect(texts).toEqual(texts.map((text) => text.trim()));
  });
});
