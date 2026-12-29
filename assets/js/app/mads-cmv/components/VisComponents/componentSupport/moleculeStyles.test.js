import { describe, expect, test } from 'vitest';
import { DRAW_TYPES, atomStyle } from './moleculeStyles';

describe('atomStyle', () => {
  test.each(DRAW_TYPES)(
    '%s takes the color of the element or the given one',
    (type) => {
      const parts = (style) =>
        Object.entries(style).filter(
          ([name]) => !(type === DRAW_TYPES[0] && name === 'stick')
        );
      parts(atomStyle(type)).forEach(([, part]) =>
        expect(part.colorscheme).toBe('Jmol')
      );
      parts(atomStyle(type, { color: 'purple' })).forEach(([, part]) => {
        expect(part).toMatchObject({ color: 'purple' });
        expect(part).not.toHaveProperty('colorscheme');
      });
    }
  );

  test('bonds take their own color and size', () => {
    const bonds = { color: 'red', size: 0.5 };
    expect(atomStyle('Ball and Stick', { bonds }).stick).toEqual({
      color: 'red',
      radius: 0.25,
    });
    expect(atomStyle('Ball and Stick', { bonds: { size: NaN } }).stick).toEqual(
      { color: '#777777', radius: 0.15 }
    );
  });

  test('double bonds of a wireframe are as far apart as their lines are thick', () => {
    // 3Dmol.js puts two lines of the scaled radius r at 1.5 r from the middle.
    const { radius, doubleBondScaling } = atomStyle('Wireframe').stick;
    expect(radius * doubleBondScaling).toBeGreaterThanOrEqual(0.04);
  });

  test('an unknown type is drawn as the default', () => {
    expect(atomStyle('cartoon')).toEqual(atomStyle('Ball and Stick'));
  });

  test('a highlighted atom is seen in every type', () => {
    DRAW_TYPES.forEach((type) => {
      const { sphere } = atomStyle(type, {
        color: 'purple',
        highlight: 'selected',
      });
      expect(sphere).toEqual({
        color: '#39ff14',
        scale: type === 'van der Waals Spheres' ? 1 : 0.6,
      });
    });
  });
});
