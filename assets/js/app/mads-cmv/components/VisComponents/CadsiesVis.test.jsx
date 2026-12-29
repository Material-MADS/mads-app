import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import Cadsies from './CadsiesVis';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

const saved = '<div class="draggable" id="object1">Label</div>';
// The component remembers its content by ID, so every test needs its own.
let id = 0;
const show = (options) => {
  id += 1;
  return render(
    <Cadsies
      id={`v${id}`}
      options={{ enableDemoSampleData: true, ws: '', ...options }}
    />
  ).container;
};
const area = (container) => container.querySelector(`#largerArea_v${id}`);

describe('Cadsies', () => {
  // The content of this area is saved with the workspace, so spaces added here
  // would become more each time it is opened.
  it('shows the saved content without adding to it', () => {
    const content = area(show({ ws: saved }));
    expect(content.innerHTML).toBe(saved);
  });

  it('adds no spaces around the text of a template', () => {
    const templates = [...show().querySelectorAll('[data-template-id]')];
    const texts = templates.map((template) => template.textContent);
    expect(texts.length).toBeGreaterThan(0);
    expect(texts).toEqual(texts.map((text) => text.trim()));
  });

  const drag = (container) => {
    const template = container.querySelector('#cadsiesTemplate1');
    document.elementFromPoint = () => area(container);
    fireEvent.mouseDown(template, { which: 1 });
    expect(container.querySelectorAll('#cadsiesTemplate1')).toHaveLength(2);
    fireEvent.mouseUp(template);
    delete document.elementFromPoint;
    return area(container).querySelector('.draggable');
  };
  const choose = (container, element, action) => {
    fireEvent.contextMenu(element);
    fireEvent.click(container.querySelector(`[data-action="${action}"]`));
  };

  it('copies a template into the area when it is dropped there', () => {
    const container = show();
    expect(drag(container).textContent).toContain('GOLDEN');
    expect(area(container).children).toHaveLength(1);
    expect(container.querySelectorAll('#cadsiesTemplate1')).toHaveLength(1);
  });

  it('duplicates an object', () => {
    const container = show();
    choose(container, drag(container), 'duplicate');
    const [first, second, ...others] = area(container).children;
    expect(others).toEqual([]);
    expect(second.id).toMatch(/^object\d+$/);
    expect(second.id).not.toBe(first.id);
    expect(second.className).toBe(first.className);
    expect(second.dataset.templateId).toBe('1');
    expect(second.textContent).toContain('GOLDEN');
  });

  it('opens the settings of an object', () => {
    const container = show();
    choose(container, drag(container), 'openSettings');
    expect(document.querySelectorAll('body > .modal-overlay')).toHaveLength(1);
    expect(document.querySelectorAll('body > .modal')).toHaveLength(1);
  });
});
