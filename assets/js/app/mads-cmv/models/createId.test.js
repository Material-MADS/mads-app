import { describe, expect, it } from 'vitest';
import createId from './createId';
import ColorTag from './ColorTag';
import View from './View';

describe('createId', () => {
  // The id is part of element ids and jQuery selectors, and the title of a
  // view shows it.
  it('makes a short id that is safe in a CSS selector', () => {
    for (let i = 0; i < 1000; i += 1) {
      expect(createId()).toMatch(/^[a-z][a-z0-9]{9}$/);
    }
  });

  it('does not repeat an id', () => {
    const ids = Array.from({ length: 10000 }, createId);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe.each([
  ['View', View],
  ['ColorTag', ColorTag],
])('%s', (name, Model) => {
  it('gets a new id', () => {
    expect(new Model().id).toMatch(/^[a-z][a-z0-9]{9}$/);
    expect(new Model().id).not.toBe(new Model().id);
  });

  it('keeps the id of a saved workspace', () => {
    expect(new Model({ id: 'OZ_-9aB1c' }).id).toBe('OZ_-9aB1c');
  });
});
