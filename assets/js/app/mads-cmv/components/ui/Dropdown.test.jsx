import React, { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { Dropdown as SemanticDropdown } from 'semantic-ui-react';
import Dropdown from './Dropdown';

const options = ['temp', 'yield (%)', 'yield.c2'].map((text) => ({
  key: text,
  text,
  value: text,
}));

let consoleError;
beforeEach(() => {
  consoleError = vi.spyOn(console, 'error');
});
afterEach(() => {
  cleanup();
  // The dropdown of semantic-ui-react causes it.
  const others = consoleError.mock.calls.filter(
    ([message]) => !String(message).includes('findDOMNode')
  );
  expect(others).toEqual([]);
});

const press = (element, key) => fireEvent.keyDown(element, { key });
const pressOutside = () => {
  // What a browser sends for a click on something that takes no focus.
  fireEvent.mouseDown(document.body);
  document.activeElement.blur();
  fireEvent.mouseUp(document.body);
  fireEvent.click(document.body);
};
const click = (element) => {
  // The mouse is over an element before it clicks.
  fireEvent.mouseMove(element);
  fireEvent.mouseDown(element);
  fireEvent.mouseUp(element);
  fireEvent.click(element);
};

function setUp(props) {
  const onChange = vi.fn();
  const onBlur = vi.fn();
  const onKeyDown = vi.fn();
  const onSubmit = vi.fn((e) => e.preventDefault());
  function Field({ value: first, ...rest }) {
    const [value, setValue] = useState(first);
    return (
      <form onSubmit={onSubmit} onKeyDown={onKeyDown}>
        <Dropdown
          name="field"
          placeholder="Columns"
          options={options}
          {...rest}
          value={value}
          onBlur={onBlur}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
      </form>
    );
  }
  const view = render(<Field {...props} />);
  const root = view.container.querySelector('[name="field"]');
  const all = (selector) => [...root.querySelectorAll(selector)];
  return {
    ...view,
    Field,
    root,
    onChange,
    onBlur,
    onKeyDown,
    onSubmit,
    input: root.querySelector('input.search'),
    // What takes the keys.
    keys: root.querySelector('input.search') ?? root,
    text: () => root.querySelector(':scope > .text').textContent,
    labels: () => all(':scope > .label').map((l) => l.textContent),
    items: () => all('.item').map((i) => i.textContent),
    item: (text) => all('.item').find((i) => i.textContent === text),
    isOpen: () => root.classList.contains('visible'),
  };
}

// The stylesheet of Semantic UI makes the look, so the same elements with the
// same classes look the same. Remove this part together with semantic-ui-react.
describe('looks like the one of semantic-ui-react', () => {
  // Without what the stylesheet does not use.
  const outline = (element) => ({
    tag: element.tagName,
    classes: [...element.classList].filter((c) => c !== 'selected').sort(),
    style: element.getAttribute('style') ?? '',
    name: element.getAttribute('name'),
    id: element.id.replace(/^downshift.*|^:.*|^_r_.*/, ''),
    children: [...element.childNodes].map((node) =>
      node.nodeType === 3 ? node.textContent : outline(node)
    ),
  });
  const withoutItems = (root) => {
    const copy = root.cloneNode(true);
    copy.querySelectorAll('.item, .message').forEach((item) => item.remove());
    return outline(copy);
  };

  const colors = ['Red', 'Blue'].map((value) => ({
    key: value,
    text: value,
    value,
    style: { backgroundColor: value.toLowerCase() },
  }));
  const cases = [
    ['nothing selected', { value: '' }],
    ['one selected', { value: 'temp' }],
    [
      'a value of 0',
      { value: 0, options: [{ key: 0, text: 'Pen', value: 0 }] },
    ],
    ['a value that is not an option', { value: 'gone' }],
    ['a color', { value: 'Red', options: colors, style: { color: 'red' } }],
    ['one to clear', { value: 'temp', clearable: true }],
    ['nothing to clear', { value: '', clearable: true }],
    ['disabled', { value: 'temp', disabled: true }],
    ['an error', { value: '', error: true }],
    ['a disabled option', { options: [{ ...options[0], disabled: true }] }],
    ['no options', { value: '', options: [] }],
    ['a place in a menu', { value: 'temp', id: 'source', className: 'item' }],
    [
      'a heading among the options',
      {
        value: 'temp',
        options: [
          { key: 1, children: <i>Heading</i>, disabled: true },
          ...options,
        ],
      },
    ],
    ['several, none selected', { value: [], multiple: true }],
    ['several', { value: ['temp', 'yield.c2', 'gone'], multiple: true }],
  ];

  for (const search of [false, true]) {
    it.each(cases)(`%s, search ${search}`, (_, props) => {
      const both = [SemanticDropdown, Dropdown].map((Component) => {
        const { container } = render(
          <Component
            name="field"
            fluid
            selection
            search={search}
            placeholder="Columns"
            options={options}
            {...props}
          />
        );
        return container.firstChild;
      });
      expect(withoutItems(both[1])).toEqual(withoutItems(both[0]));
      if (props.disabled) return;
      // Without a selection, the old one shows its first option while open.
      if (!props.multiple && !['temp', 'Red', 0].includes(props.value)) return;
      for (const root of both) {
        click(root);
        expect(root.classList).toContain('visible');
        expect(root.querySelectorAll('.item').length).toBeGreaterThan(0);
        // One closes when the other one opens.
        root.dataset.outline = JSON.stringify(outline(root));
        pressOutside();
      }
      const [before, after] = both.map((r) => JSON.parse(r.dataset.outline));
      // The option's style lets a click through the menu; it needs none here.
      const clean = (o) =>
        JSON.parse(JSON.stringify(o).replaceAll(/ ?pointer-events: all;/g, ''));
      expect(clean(after)).toEqual(clean(before));
    });
  }
});

describe.each([
  ['without search', {}],
  ['with search', { search: true }],
])('select one %s', (_, search) => {
  it('selects with the mouse and closes', () => {
    const t = setUp({ value: '', ...search });
    expect(t.isOpen()).toBe(false);
    click(t.root);
    expect(t.isOpen()).toBe(true);
    expect(t.items()).toEqual(['temp', 'yield (%)', 'yield.c2']);
    click(t.item('yield (%)'));
    expect(t.onChange.mock.calls).toEqual([['yield (%)']]);
    expect(t.isOpen()).toBe(false);
    expect(t.text()).toBe('yield (%)');
  });

  it('selects with the keys, without submitting the form', () => {
    const t = setUp({ value: 'temp', ...search });
    t.keys.focus();
    press(t.keys, 'ArrowDown');
    expect(t.isOpen()).toBe(true);
    press(t.keys, 'ArrowDown');
    expect(t.text()).toBe('yield (%)');
    expect(t.onChange).not.toHaveBeenCalled();
    // False: the default, submitting the form, was prevented.
    expect(press(t.keys, 'Enter')).toBe(false);
    expect(t.onChange.mock.calls).toEqual([['yield (%)']]);
    expect(t.isOpen()).toBe(false);
  });

  it('keeps what the keys reached when something else is clicked', () => {
    const t = setUp({ value: 'temp', ...search });
    t.keys.focus();
    press(t.keys, 'ArrowDown');
    press(t.keys, 'ArrowDown');
    pressOutside();
    expect(t.onChange.mock.calls).toEqual([['yield (%)']]);
    expect(t.isOpen()).toBe(false);
  });

  it('selects nothing when it is only opened and closed', () => {
    const t = setUp({ value: '', ...search });
    click(t.root);
    fireEvent.mouseMove(t.item('temp'));
    pressOutside();
    expect(t.isOpen()).toBe(false);
    expect(t.onChange).not.toHaveBeenCalled();
    expect(t.text()).toBe('Columns');
  });

  it('Escape closes only the list, and keeps the value', () => {
    const t = setUp({ value: 'temp', ...search });
    click(t.root);
    press(t.keys, 'ArrowDown');
    t.onKeyDown.mockClear();
    press(t.keys, 'Escape');
    expect(t.isOpen()).toBe(false);
    // The dialog around it does not hear of it.
    expect(t.onKeyDown).not.toHaveBeenCalled();
    press(t.keys, 'Escape');
    expect(t.onKeyDown).toHaveBeenCalledTimes(1);
    expect(t.onChange).not.toHaveBeenCalled();
    expect(t.text()).toBe('temp');
  });

  it('a value of 0 is a value', () => {
    const t = setUp({
      value: 1,
      options: [
        { key: 'pen', text: 'Pen', value: 0 },
        { key: 'eraser', text: 'Eraser', value: 1 },
      ],
      ...search,
    });
    click(t.root);
    click(t.item('Pen'));
    expect(t.onChange.mock.calls).toEqual([[0]]);
    expect(t.text()).toBe('Pen');
  });

  it('does not select a disabled option', () => {
    const t = setUp({
      value: '',
      options: [{ ...options[0], disabled: true }, options[1]],
      ...search,
    });
    click(t.root);
    click(t.item('temp'));
    expect(t.isOpen()).toBe(true);
    press(t.keys, 'ArrowDown');
    press(t.keys, 'Enter');
    expect(t.onChange.mock.calls).toEqual([['yield (%)']]);
  });

  it('does not open when it is disabled', () => {
    const t = setUp({ value: 'temp', disabled: true, ...search });
    click(t.root);
    press(t.keys, 'ArrowDown');
    expect(t.isOpen()).toBe(false);
  });

  it('can be cleared', () => {
    const t = setUp({ value: 'temp', clearable: true, ...search });
    click(t.root.querySelector(':scope > .icon'));
    expect(t.onChange.mock.calls).toEqual([['']]);
    expect(t.isOpen()).toBe(false);
  });

  it('stays cleared when it was open', () => {
    const t = setUp({ value: 'temp', clearable: true, ...search });
    click(t.root);
    click(t.root.querySelector(':scope > .icon'));
    pressOutside();
    expect(t.onChange.mock.calls).toEqual([['']]);
    expect(t.isOpen()).toBe(false);
    expect(t.text()).toBe('Columns');
  });

  it('the icon opens and closes the list', () => {
    const t = setUp({ value: 'temp', ...search });
    const icon = t.root.querySelector(':scope > .icon');
    click(icon);
    expect(t.isOpen()).toBe(true);
    click(icon);
    expect(t.isOpen()).toBe(false);
  });

  it('changes nothing by itself when the options change', () => {
    const t = setUp({ value: 'temp', ...search });
    t.rerender(<t.Field options={[options[1]]} {...search} />);
    t.rerender(<t.Field options={[]} {...search} />);
    expect(t.text()).toBe('Columns');
    t.rerender(<t.Field options={options} {...search} />);
    expect(t.text()).toBe('temp');
    expect(t.onChange).not.toHaveBeenCalled();
  });

  it('tells when the focus leaves it', () => {
    const t = setUp({ value: 'temp', ...search });
    t.keys.focus();
    click(t.root);
    click(t.item('yield.c2'));
    expect(t.onBlur).not.toHaveBeenCalled();
    t.keys.blur();
    expect(t.onBlur.mock.calls).toEqual([[]]);
  });
});

describe('search', () => {
  const type = (t, value) => fireEvent.change(t.input, { target: { value } });

  it('finds the text as it is typed, in any case', () => {
    const t = setUp({ value: '', search: true });
    type(t, 'D (');
    expect(t.items()).toEqual(['yield (%)']);
    type(t, '.');
    expect(t.items()).toEqual(['yield.c2']);
    type(t, 'nothing');
    expect(t.items()).toEqual([]);
    expect(t.root.textContent).toContain('No results found.');
  });

  it('finds numbers', () => {
    const t = setUp({
      value: '',
      search: true,
      options: [5, 10].map((n) => ({ key: n, text: n, value: n })),
    });
    type(t, '1');
    expect(t.items()).toEqual(['10']);
  });

  it('Enter selects the first match, and the search starts again', () => {
    const t = setUp({ value: 'temp', search: true });
    type(t, 'yield');
    press(t.input, 'Enter');
    expect(t.onChange.mock.calls).toEqual([['yield (%)']]);
    expect(t.input.value).toBe('');
    click(t.root);
    expect(t.items()).toHaveLength(3);
  });

  it('forgets what was typed when it is left', () => {
    const t = setUp({ value: 'temp', search: true });
    type(t, 'nothing');
    pressOutside();
    expect(t.input.value).toBe('');
    expect(t.onChange).not.toHaveBeenCalled();
    expect(t.text()).toBe('temp');
  });

  it('forgets what was typed on Escape', () => {
    const t = setUp({ value: 'temp', search: true });
    type(t, 'yield');
    press(t.input, 'Escape');
    expect(t.input.value).toBe('');
    expect(t.text()).toBe('temp');
    click(t.root);
    expect(t.items()).toHaveLength(3);
  });

  it('forgets what was typed when the icon closes it', () => {
    const t = setUp({ value: 'temp', search: true });
    type(t, 'yield');
    click(t.root.querySelector(':scope > .icon'));
    expect(t.isOpen()).toBe(false);
    expect(t.input.value).toBe('');
    expect(t.text()).toBe('temp');
    expect(t.onChange).not.toHaveBeenCalled();
  });

  it('a click while it is open keeps it open', () => {
    const t = setUp({ value: 'temp', search: true });
    click(t.root);
    type(t, 'yield');
    click(t.root.querySelector(':scope > .text'));
    expect(t.isOpen()).toBe(true);
    expect(t.items()).toHaveLength(2);
  });
});

describe.each([
  ['without search', {}],
  ['with search', { search: true }],
])('select several %s', (_, search) => {
  it('stays open, and takes what is selected off the list', () => {
    const t = setUp({ value: [], multiple: true, ...search });
    click(t.root);
    click(t.item('yield.c2'));
    click(t.item('temp'));
    expect(t.onChange.mock.calls).toEqual([
      [['yield.c2']],
      [['yield.c2', 'temp']],
    ]);
    expect(t.isOpen()).toBe(true);
    expect(t.items()).toEqual(['yield (%)']);
    expect(t.labels()).toEqual(['yield.c2', 'temp']);
  });

  it('selects with the keys one after another', () => {
    const t = setUp({ value: [], multiple: true, ...search });
    t.keys.focus();
    press(t.keys, 'ArrowDown');
    press(t.keys, 'Enter');
    press(t.keys, 'Enter');
    expect(t.onChange).toHaveBeenLastCalledWith(['temp', 'yield (%)']);
  });

  it('passes over a disabled option', () => {
    const t = setUp({
      value: [],
      multiple: true,
      options: [options[0], { ...options[1], disabled: true }, options[2]],
      ...search,
    });
    t.keys.focus();
    press(t.keys, 'ArrowDown');
    press(t.keys, 'Enter');
    press(t.keys, 'Enter');
    expect(t.onChange).toHaveBeenLastCalledWith(['temp', 'yield.c2']);
  });

  it('selects nothing by leaving it', () => {
    const t = setUp({ value: ['temp'], multiple: true, ...search });
    t.keys.focus();
    press(t.keys, 'ArrowDown');
    press(t.keys, 'ArrowDown');
    pressOutside();
    expect(t.isOpen()).toBe(false);
    expect(t.onChange).not.toHaveBeenCalled();
  });

  it('removes one with its icon, without opening', () => {
    const t = setUp({ value: ['temp', 'yield.c2'], multiple: true, ...search });
    click(t.root.querySelector('.label .icon'));
    expect(t.onChange.mock.calls).toEqual([[['yield.c2']]]);
    expect(t.isOpen()).toBe(false);
  });
});

it('goes on after the one that was found by typing', () => {
  const t = setUp({ value: [], multiple: true, search: true });
  fireEvent.change(t.input, { target: { value: '(%' } });
  press(t.input, 'Enter');
  press(t.input, 'Enter');
  expect(t.onChange).toHaveBeenLastCalledWith(['yield (%)', 'yield.c2']);
});

it('Backspace removes the last one only when nothing is typed', () => {
  const t = setUp({
    value: ['temp', 'yield.c2'],
    multiple: true,
    search: true,
  });
  fireEvent.change(t.input, { target: { value: 'x' } });
  press(t.input, 'Backspace');
  expect(t.onChange).not.toHaveBeenCalled();
  fireEvent.change(t.input, { target: { value: '' } });
  press(t.input, 'Backspace');
  expect(t.onChange.mock.calls).toEqual([[['temp']]]);
});
