import React, { useState } from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import * as semantic from 'semantic-ui-react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as own from './Modal';

const { Confirm, Modal, ModalActions, ModalContent, ModalHeader } = own;

let resized;
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback) {
        resized = callback;
      }
      observe() {}
      disconnect() {}
    }
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const dialogs = () => [...document.querySelectorAll('.ui.modal')];
const escape = (target = document.body, more = {}) =>
  fireEvent.keyDown(target, { key: 'Escape', ...more });
const press = (down, up = down, click = up) => {
  fireEvent.mouseDown(down);
  fireEvent.mouseUp(up);
  fireEvent.click(click);
};

// To be removed together with semantic-ui-react.
describe('makes the same elements as Semantic UI React', () => {
  const html = (node) => {
    node.querySelectorAll('[type]').forEach((n) => n.removeAttribute('type'));
    node.querySelectorAll('[class]').forEach((n) => {
      n.className = [...n.classList].sort().join(' ');
    });
    node.querySelectorAll('[style]').forEach((n) => {
      // Last, as the order of the attributes means nothing
      const style = n.getAttribute('style');
      n.removeAttribute('style');
      n.setAttribute('style', style);
    });
    return node.outerHTML;
  };
  const made = (ui) => {
    const view = render(ui);
    const result = [
      html(document.querySelector('.dimmer').cloneNode(true)),
      [...document.body.classList].sort(),
      document.querySelector('.dimmer').parentNode === document.body,
    ];
    view.unmount();
    expect(document.body.classList).toHaveLength(0);
    return result;
  };

  it.each([
    {},
    { size: 'small' },
    { basic: true, size: 'fullscreen' },
    { className: 'mine', style: { color: 'red' } },
  ])('a dialog with %j', (props) => {
    const dialog = (from) => (
      <from.Modal open {...props}>
        <from.ModalHeader>Title</from.ModalHeader>
        <from.ModalContent image style={{ display: 'flex' }}>
          <from.ModalDescription>Text</from.ModalDescription>
        </from.ModalContent>
        <from.ModalContent scrolling>More</from.ModalContent>
        <from.ModalActions>Buttons</from.ModalActions>
      </from.Modal>
    );
    expect(made(dialog(own))).toEqual(made(dialog(semantic)));
  });

  it('a question', () => {
    const question = (from) => <from.Confirm open content="Overwrite it?" />;
    expect(made(question(own))).toEqual(made(question(semantic)));
  });
});

it('has nothing in the page while it is closed', () => {
  render(<Modal open={false}>text</Modal>);
  expect(dialogs()).toHaveLength(0);
  expect(document.body.classList).toHaveLength(0);
});

it('passes other props on to the dialog', () => {
  const onMouseDown = vi.fn();
  render(
    <Modal open onMouseDown={onMouseDown}>
      <p>text</p>
    </Modal>
  );
  fireEvent.mouseDown(screen.getByText('text'));
  expect(onMouseDown).toHaveBeenCalledTimes(1);
});

describe('Escape', () => {
  it('closes the dialog', () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} />);
    fireEvent.keyDown(document.body, { key: 'a' });
    expect(onClose).not.toHaveBeenCalled();
    escape();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('is left to what handles it in the dialog', () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose}>
        <input onKeyDown={(event) => event.stopPropagation()} />
      </Modal>
    );
    escape(screen.getByRole('textbox'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('only ends the input of Japanese and other composed text', () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} />);
    escape(document.body, { isComposing: true });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes one dialog at a time, the last opened first', () => {
    const Two = () => {
      const [first, setFirst] = useState(true);
      const [second, setSecond] = useState(false);
      return (
        <>
          {/* Opened last, though it comes first */}
          <Modal open={second} onClose={() => setSecond(false)}>
            second
          </Modal>
          <Modal open={first} onClose={() => setFirst(false)}>
            first
            <button onClick={() => setSecond(true)}>open</button>
          </Modal>
        </>
      );
    };
    render(<Two />);
    fireEvent.click(screen.getByText('open'));
    expect(dialogs()).toHaveLength(2);
    expect(dialogs().at(-1).textContent).toBe('second');
    escape();
    expect(dialogs().map((d) => d.textContent)).toEqual(['firstopen']);
    expect([...document.body.classList].sort()).toEqual(['dimmable', 'dimmed']);
    escape();
    expect(dialogs()).toHaveLength(0);
    expect(document.body.classList).toHaveLength(0);
  });

  it('does not reach the dialog below one that cannot be closed so', () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} />);
    render(<Modal open>message</Modal>);
    escape();
    press(document.querySelectorAll('.dimmer')[1]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('calls the handler of the last render', () => {
    const [old, current] = [vi.fn(), vi.fn()];
    const view = render(<Modal open onClose={old} />);
    view.rerender(<Modal open onClose={current} />);
    escape();
    expect(old).not.toHaveBeenCalled();
    expect(current).toHaveBeenCalledTimes(1);
  });
});

describe('the mouse', () => {
  const setUp = () => {
    const onClose = vi.fn();
    render(
      // Like the settings of a view, which keep the grid from moving.
      <Modal open onClose={onClose} onMouseDown={(e) => e.stopPropagation()}>
        <p>text</p>
      </Modal>
    );
    const around = document.querySelector('.dimmer');
    return { onClose, around, text: screen.getByText('text') };
  };

  it('closes the dialog with a click beside it', () => {
    const { onClose, around, text } = setUp();
    press(text);
    expect(onClose).not.toHaveBeenCalled();
    press(around);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // The browser then sends the click to the element around both.
  it('does not close it when only one end of a drag is beside it', () => {
    const { onClose, around, text } = setUp();
    press(text, around, around);
    press(around, text, around);
    // Released outside of the window, so without a click
    fireEvent.mouseDown(around);
    press(text, around, around);
    expect(onClose).not.toHaveBeenCalled();
  });
});

it('lets the page scroll while a dialog does not fit in the window', () => {
  const size = vi.spyOn(Element.prototype, 'getBoundingClientRect');
  const height = (value) => size.mockReturnValue({ height: value });
  height(window.innerHeight - 101);
  const view = render(<Modal open>text</Modal>);
  const isScrolling = () =>
    [dialogs()[0], document.body].map((n) => n.classList.contains('scrolling'));
  expect(isScrolling()).toEqual([false, false]);

  height(window.innerHeight - 100);
  act(() => resized());
  expect(isScrolling()).toEqual([true, true]);

  height(100);
  fireEvent(window, new Event('resize'));
  expect(isScrolling()).toEqual([false, false]);

  height(5000);
  fireEvent(window, new Event('resize'));
  view.rerender(<Modal open={false}>text</Modal>);
  expect(document.body.classList).toHaveLength(0);
});

it('asks a question', () => {
  const [onCancel, onConfirm] = [vi.fn(), vi.fn()];
  render(
    <Confirm open content="Sure?" onCancel={onCancel} onConfirm={onConfirm} />
  );
  fireEvent.click(screen.getByRole('button', { name: 'OK' }));
  expect([onCancel, onConfirm].map((f) => f.mock.calls.length)).toEqual([0, 1]);
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  escape();
  expect([onCancel, onConfirm].map((f) => f.mock.calls.length)).toEqual([2, 1]);
});

it('shows its parts', () => {
  render(
    <Modal open>
      <ModalHeader>Title</ModalHeader>
      <ModalContent>Text</ModalContent>
      <ModalActions>Buttons</ModalActions>
    </Modal>
  );
  expect(dialogs()[0].textContent).toBe('TitleTextButtons');
});
