import React, { createRef } from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { Popup as SemanticPopup } from 'semantic-ui-react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InfoBox, Popup } from './Popup';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wait = (ms) => act(() => vi.advanceTimersByTimeAsync(ms));
const popup = () => document.querySelector('.ui.popup');
const sign = () => screen.getByText('sign');
const open = async () => {
  fireEvent.mouseEnter(sign());
  await wait(60);
  expect(popup()).not.toBeNull();
};

// To be removed together with semantic-ui-react.
describe('makes the same elements as Semantic UI React', () => {
  const html = () => {
    const node = popup().cloneNode(true);
    node.className = [...node.classList].sort().join(' ');
    return [
      node.outerHTML,
      document.querySelectorAll('body > div > .ui.popup').length,
    ];
  };
  const shown = async (ui) => {
    const view = render(ui);
    const trigger = view.container.innerHTML;
    await open();
    const result = [trigger, ...html()];
    view.unmount();
    return result;
  };

  it.each([
    { content: 'text', size: 'small' },
    { content: <p>text</p>, size: 'mini', wide: true },
    { children: <p>text</p>, size: 'small', wide: 'very' },
    { content: 'text', position: 'bottom center' },
    { content: 'text', style: { color: 'red' } },
  ])('a popup with %j', async (props) => {
    const ui = (From) => <From trigger={<span>sign</span>} {...props} />;
    expect(await shown(ui(Popup))).toEqual(await shown(ui(SemanticPopup)));
  });

  it('the box over a chart', async () => {
    const anchor = { current: document.body };
    const props = { id: 'infoPopup', wide: true, style: { zIndex: '900' } };
    const own = render(
      <InfoBox anchor={anchor} offset={() => [400, -25]} open {...props}>
        <div>text</div>
      </InfoBox>
    );
    await wait(0);
    const result = html();
    own.unmount();
    render(
      <SemanticPopup context={anchor} offset={() => [400, -25]} open {...props}>
        <div>text</div>
      </SemanticPopup>
    );
    await wait(0);
    expect(result).toEqual(html());
  });
});

describe('a popup', () => {
  const setUp = (props) =>
    render(
      <Popup trigger={<span>sign</span>} content={<a>text</a>} {...props} />
    );

  it('opens and closes with the mouse, after a moment', async () => {
    setUp();
    fireEvent.mouseEnter(sign());
    await wait(40);
    expect(popup()).toBeNull();
    await wait(20);
    expect(popup()).not.toBeNull();
    fireEvent.mouseLeave(sign());
    await wait(60);
    expect(popup()).not.toBeNull();
    await wait(20);
    expect(popup()).toBeNull();
  });

  it('does not open when the mouse only passes', async () => {
    setUp();
    fireEvent.mouseEnter(sign());
    await wait(30);
    fireEvent.mouseLeave(sign());
    await wait(200);
    expect(popup()).toBeNull();
  });

  it('stays when the mouse comes back at once', async () => {
    setUp();
    await open();
    fireEvent.mouseLeave(sign());
    await wait(30);
    fireEvent.mouseEnter(sign());
    await wait(200);
    expect(popup()).not.toBeNull();
  });

  it.each([
    [undefined, false],
    [true, true],
  ])(
    'with hoverable=%s, is open while the mouse is on it: %s',
    async (hoverable, isOpen) => {
      setUp({ hoverable });
      await open();
      fireEvent.mouseLeave(sign());
      await wait(30);
      fireEvent.mouseEnter(popup().parentNode);
      await wait(300);
      expect(popup() !== null).toBe(isOpen);
      if (!isOpen) return;
      fireEvent.mouseLeave(popup().parentNode);
      await wait(80);
      expect(popup()).toBeNull();
    }
  );

  it('opens and closes with a click on its trigger', async () => {
    setUp();
    fireEvent.click(sign());
    await wait(0);
    expect(popup()).not.toBeNull();
    fireEvent.click(sign());
    await wait(0);
    expect(popup()).toBeNull();
  });

  it('stays closed after a quick click and Escape', async () => {
    setUp();
    fireEvent.mouseEnter(sign());
    fireEvent.click(sign());
    await wait(0);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await wait(200);
    expect(popup()).toBeNull();
  });

  it('stays closed after the mouse came back and Escape', async () => {
    setUp();
    await open();
    fireEvent.mouseLeave(sign());
    fireEvent.mouseEnter(sign());
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await wait(200);
    expect(popup()).toBeNull();
  });

  it('closes with a click elsewhere, but not in it', async () => {
    setUp();
    fireEvent.click(sign());
    await wait(0);
    fireEvent.click(screen.getByText('text'));
    expect(popup()).not.toBeNull();
    fireEvent.click(document.body);
    expect(popup()).toBeNull();
  });

  it('closes with Escape', async () => {
    setUp();
    await open();
    fireEvent.keyDown(document.body, { key: 'a' });
    expect(popup()).not.toBeNull();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(popup()).toBeNull();
  });

  it('closes also when something else keeps the event for itself', async () => {
    setUp();
    const stop = (event) => event.stopPropagation();
    render(<input onClick={stop} onKeyDown={stop} />);
    await open();
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(popup()).toBeNull();
    await open();
    fireEvent.click(screen.getByRole('textbox'));
    expect(popup()).toBeNull();
  });

  it('leaves the events of the trigger and its ref alone', () => {
    const ref = createRef();
    const handlers = {
      onClick: vi.fn(),
      onMouseEnter: vi.fn(),
      onMouseLeave: vi.fn(),
    };
    setUp({
      trigger: (
        <span ref={ref} {...handlers}>
          sign
        </span>
      ),
    });
    fireEvent.mouseEnter(sign());
    fireEvent.click(sign());
    fireEvent.mouseLeave(sign());
    Object.values(handlers).forEach((f) => expect(f).toHaveBeenCalledTimes(1));
    expect(ref.current).toBe(sign());
  });

  it('opens nothing after it has left the page', async () => {
    const error = vi.spyOn(console, 'error');
    const view = setUp();
    fireEvent.mouseEnter(sign());
    view.unmount();
    await wait(200);
    expect(popup()).toBeNull();
    expect(error).not.toHaveBeenCalled();
  });
});

it('the box over a chart is in the page only while it is open', async () => {
  const anchor = { current: document.body };
  const box = (isOpen) => (
    <InfoBox anchor={anchor} open={isOpen}>
      text
    </InfoBox>
  );
  const view = render(box(false));
  expect(popup()).toBeNull();
  view.rerender(box(true));
  await wait(0);
  expect(popup().textContent).toBe('text');
  fireEvent.click(document.body);
  expect(popup()).not.toBeNull();
  view.rerender(box(false));
  expect(popup()).toBeNull();
});

it('the box over a chart takes another offset while it is open', async () => {
  const anchor = { current: document.body };
  const used = [];
  const box = (width) => (
    <InfoBox
      anchor={anchor}
      offset={() => {
        used.push(width);
        return [width, 0];
      }}
      open
    >
      text
    </InfoBox>
  );
  const view = render(box(500));
  await wait(0);
  view.rerender(box(800));
  await wait(0);
  expect(used.at(-1)).toBe(800);
});
