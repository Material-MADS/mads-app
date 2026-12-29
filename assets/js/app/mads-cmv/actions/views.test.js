import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api';
import {
  addDatasetView,
  sendRequestViewUpdate,
  setLoadingState,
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
  const view = { id: 'v1', settings: {} };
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
});
