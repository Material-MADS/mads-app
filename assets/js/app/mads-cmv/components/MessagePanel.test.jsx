import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import MessagePanel from './MessagePanel';

afterEach(cleanup);

const show = (props) => {
  const handlers = { onDismiss: vi.fn(), onConfirm: vi.fn() };
  render(
    <MessagePanel
      messageOpen
      header="Header"
      content="Too many bins"
      type="error"
      {...handlers}
      {...props}
    />
  );
  return handlers;
};
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));

describe('MessagePanel', () => {
  it('shows nothing while it is closed', () => {
    show({ messageOpen: false });
    expect(screen.queryByText('Too many bins')).toBeNull();
  });

  it('shows a message that can be dismissed', () => {
    const { onDismiss, onConfirm } = show();
    expect(screen.getByText('Too many bins')).toBeDefined();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    click('Dismiss');
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('loads changed data only after a yes', () => {
    const { onDismiss, onConfirm } = show({ type: 'workspace-data-changed' });
    click('Yes, load updated data');
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('keeps the data after a no', () => {
    const { onDismiss, onConfirm } = show({ type: 'workspace-data-changed' });
    click('No');
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
