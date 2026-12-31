import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import api from '../api';
import { saveModel, setLoadingState } from '.';

let dispatched;
const dispatch = (action) => dispatched.push(action);
const messages = () =>
  dispatched.map((a) => a.message?.content ?? a.content).filter(Boolean);

beforeEach(() => {
  dispatched = [];
});
afterEach(() => vi.restoreAllMocks());

it('tells that the model is stored', async () => {
  vi.spyOn(api.prediction, 'createModel').mockResolvedValue({ data: {} });
  expect(await saveModel('mine', {}, false)(dispatch)).toBe(true);
  expect(messages()).toEqual(['The model is stored.']);
  expect(dispatched[0]).toEqual(setLoadingState(true));
  expect(dispatched).toContainEqual(setLoadingState(false));
});

it.each([
  ['a new model', 'createModel', [false]],
  ['a model to overwrite', 'updateModel', [true, 7]],
])('tells why %s is not stored', async (_, request, args) => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(api.prediction, request).mockRejectedValue({
    response: { status: 400, data: { detail: 'Too many rows' } },
  });
  expect(await saveModel('mine', {}, ...args)(dispatch)).toBe(false);
  expect(messages()).toEqual(['The model is not stored. Too many rows']);
  expect(dispatched).toContainEqual(setLoadingState(false));
});
