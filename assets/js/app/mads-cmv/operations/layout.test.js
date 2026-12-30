import { describe, expect, it } from 'vitest';
import {
  COLUMNS,
  dropView,
  placeViews,
  resizedUnits,
  sizeInUnits,
  sortViews,
} from './layout';

const view = (id, x, y, h = 60) => ({ id, rgl: { x, y, w: 80, h } });
const ids = (views) => views.map(({ id }) => id).join('');

describe('sizeInUnits', () => {
  it('leaves room around the view', () => {
    expect(sizeInUnits({ width: 402, height: 430 }, 6)).toEqual({
      w: 69,
      h: 442,
    });
  });

  it('is never wider than the grid', () => {
    expect(sizeInUnits({ width: 9000, height: 40 }, 6).w).toBe(COLUMNS);
  });
});

describe('placeViews', () => {
  it('fills the rows with the views in their order', () => {
    const views = ['a', 'b', 'c'].map((id) => ({ id }));
    const size = { w: 500, h: 60 };
    expect(
      placeViews(views, { a: size, b: { w: 450, h: 80 }, c: size })
    ).toEqual([
      { i: 'a', x: 0, y: 0, w: 500, h: 60 },
      { i: 'b', x: 500, y: 0, w: 450, h: 80 },
      { i: 'c', x: 0, y: 80, w: 500, h: 60 },
    ]);
  });
});

describe('sortViews', () => {
  it('sorts by row and column', () => {
    const views = [view('c', 0, 60), view('b', 80, 0), view('a', 0, 0)];
    expect(ids(sortViews(views))).toBe('abc');
    expect(ids(views)).toBe('cba');
  });

  it('keeps the order when a view was added since the others were moved', () => {
    const views = [view('a', 0, 0), { id: 'x', rgl: {} }, view('b', 80, 0)];
    expect(ids(sortViews(views))).toBe('axb');
  });
});

describe('dropView', () => {
  // a b
  // c   d
  const views = [
    view('a', 0, 0),
    view('b', 80, 0),
    { id: 'c', rgl: { x: 0, y: 60, w: 160, h: 60 } },
    view('d', 160, 60),
  ];

  it.each([
    ['d', 0, 0, 'dabc', 'before a'],
    ['d', 5, 9, 'dabc', 'before a'],
    ['d', 80, 5, 'adbc', 'before b'],
    ['d', 170, 5, 'abdc', 'after b'],
    ['a', 80, 3, 'bacd', 'after b'],
    ['a', 45, 0, 'bacd', 'after b'],
    ['b', 30, 0, 'bacd', 'before a'],
    ['a', 0, 62, 'bacd', 'before c'],
    ['a', 160, 58, 'bcad', 'before d'],
    ['a', 0, 119, 'bcda', 'after d'],
    ['c', 0, 0, 'cabd', 'before a'],
  ])('drops %s at %i, %i: %s', (id, x, y, order, place) => {
    const result = dropView(views, id, { x, y });
    expect(ids(result.views)).toBe(order);
    expect(`${result.side} ${result.id}`).toBe(place);
  });

  it.each([
    ['a', 10, 9],
    ['b', 90, 4],
    ['c', 9, 70],
    ['d', 150, 60],
  ])('leaves %s where it is after a small move', (id, x, y) => {
    expect(ids(dropView(views, id, { x, y }).views)).toBe('abcd');
  });
});

describe('resizedUnits', () => {
  const before = { w: 400, h: 300 };

  it('takes the new size', () => {
    expect(resizedUnits(before, { w: 380, h: 350 }, 1.5)).toEqual({
      w: 380,
      h: 350,
    });
  });

  // The grid rounds the size that was not changed to whole columns or rows.
  it('ignores what the grid rounds', () => {
    expect(resizedUnits(before, { w: 401, h: 350 }, 1.5)).toEqual({
      w: 400,
      h: 350,
    });
    expect(resizedUnits(before, { w: 380, h: 298 }, 1.5)).toEqual({
      w: 380,
      h: 300,
    });
  });
});
