import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api';
import {
  addDatasetView,
  requestViewFile,
  sendRequestViewUpdate,
  setLoadingState,
  updateView,
  viewUpdateErrorMessage,
} from '.';

const refused = (status, detail) => ({
  response: { status, data: { detail } },
});

describe('viewUpdateErrorMessage', () => {
  it.each([401, 403])('asks to log in for %i', (status) => {
    expect(viewUpdateErrorMessage(refused(status, 'No'))).toMatch(/^Log in/);
  });

  it("shows the server's explanation", () => {
    expect(viewUpdateErrorMessage(refused(400, 'Too many bins'))).toBe(
      'Too many bins'
    );
  });

  it.each([[new Error('Network Error')], [refused(500)], [undefined]])(
    'has a message for %o',
    (error) => {
      expect(viewUpdateErrorMessage(error)).toMatch(/^The calculation failed/);
    }
  );
});

describe('sendRequestViewUpdate', () => {
  // Frozen like the state of Redux should be: writing to it throws.
  const view = Object.freeze({ id: 'v1', settings: Object.freeze({}) });
  let dispatched;
  // Runs the actions that are functions, as redux-thunk does.
  const dispatch = (action) =>
    typeof action === 'function' ? action(dispatch) : dispatched.push(action);

  beforeEach(() => {
    dispatched = [];
  });

  it('stores the result', async () => {
    const send = vi
      .spyOn(api.views, 'sendRequestViewUpdate')
      .mockResolvedValue({ data: { mean: 2 } });
    await dispatch(sendRequestViewUpdate(view, { bins: 5 }, { x: [1, 3] }));
    expect(send).toHaveBeenCalledWith(
      { id: 'v1', settings: { bins: 5 } },
      { x: [1, 3] }
    );
    expect(dispatched).toContainEqual(updateView('v1', { bins: 5 }));
    expect(dispatched).toContainEqual(addDatasetView('v1', { mean: 2 }));
    expect(dispatched).toContainEqual(setLoadingState(true));
    expect(dispatched.at(-1)).toEqual(setLoadingState(false));
  });

  it('shows why it failed and stops loading', async () => {
    vi.spyOn(console, 'dir').mockImplementation(() => {});
    vi.spyOn(api.views, 'sendRequestViewUpdate').mockRejectedValue(
      refused(400, 'Too many bins')
    );
    await dispatch(sendRequestViewUpdate(view, {}, {}));
    expect(dispatched).toContainEqual(
      expect.objectContaining({
        message: { header: '', content: 'Too many bins', type: 'error' },
      })
    );
    expect(dispatched.at(-1)).toEqual(setLoadingState(false));
  });
  it('returns a file and stores nothing', async () => {
    const send = vi
      .spyOn(api.views, 'sendRequestViewUpdate')
      .mockResolvedValue({ data: { file: 'x' } });
    const values = { options: { something: 'download' } };
    expect(await dispatch(requestViewFile(view, values))).toBe('x');
    expect(send).toHaveBeenCalledWith({ id: 'v1', settings: values }, {});
    const types = dispatched.map(({ type }) => type);
    expect(types).not.toContain(updateView('v1', {}).type);
    expect(types).not.toContain(addDatasetView('v1', {}).type);
    expect(dispatched.at(-1)).toEqual(setLoadingState(false));
  });

  it('returns no file when it failed', async () => {
    vi.spyOn(console, 'dir').mockImplementation(() => {});
    vi.spyOn(api.views, 'sendRequestViewUpdate').mockRejectedValue(
      refused(400, 'Unsupported file format')
    );
    expect(await dispatch(requestViewFile(view, {}))).toBeUndefined();
    expect(dispatched).toContainEqual(
      expect.objectContaining({
        message: {
          header: '',
          content: 'Unsupported file format',
          type: 'error',
        },
      })
    );
  });

  it.each([
    [true, () => Promise.resolve({ data: {} })],
    [false, () => Promise.reject(new Error('Network Error'))],
  ])('returns %s for its success', async (success, answer) => {
    vi.spyOn(console, 'dir').mockImplementation(() => {});
    vi.spyOn(api.views, 'sendRequestViewUpdate').mockImplementation(answer);
    expect(await dispatch(sendRequestViewUpdate(view, {}, {}))).toBe(success);
  });
});
