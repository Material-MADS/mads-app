import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { Field, reduxForm, reducer as form } from 'redux-form';
import Dropdown from './Dropdown';
import MultiSelectDropdown from './MultiSelectDropdown';

afterEach(cleanup);

const options = ['a', 'b', 'c'].map((text) => ({
  key: text,
  text,
  value: text,
}));

const click = (element) => {
  fireEvent.mouseMove(element);
  fireEvent.mouseDown(element);
  fireEvent.mouseUp(element);
  fireEvent.click(element);
};

function setUp(component, initial, props) {
  const onSubmit = vi.fn();
  const store = createStore(combineReducers({ form }));
  const Form = reduxForm({ form: 'test' })(({ handleSubmit }) => (
    <form onSubmit={handleSubmit}>
      <Field name="field" component={component} options={options} {...props} />
      <button type="submit">Submit</button>
    </form>
  ));
  const { container } = render(
    <Provider store={store}>
      <Form initialValues={{ field: initial }} onSubmit={onSubmit} />
    </Provider>
  );
  const root = container.querySelector('[name="field"]');
  return {
    root,
    value: () => store.getState().form.test.values?.field,
    state: () => store.getState().form.test,
    pick: (text) => {
      if (!root.classList.contains('visible')) click(root);
      click(
        [...root.querySelectorAll('.item')].find((i) => i.textContent === text)
      );
    },
    leave: () => {
      fireEvent.mouseDown(document.body);
      document.activeElement.blur();
      fireEvent.mouseUp(document.body);
    },
  };
}

it.each([[{}], [{ search: true }]])('one value, %o', (props) => {
  const t = setUp(Dropdown, 'a', props);
  t.pick('b');
  expect(t.value()).toBe('b');
  t.leave();
  // Leaving must not send a value, which would replace the selected one.
  expect(t.value()).toBe('b');
  expect(t.state().fields.field.touched).toBe(true);
});

it.each([[{}], [{ search: true }]])('several values, %o', (props) => {
  const t = setUp(MultiSelectDropdown, undefined, props);
  t.pick('b');
  t.pick('a');
  expect(t.value()).toEqual(['b', 'a']);
  t.leave();
  expect(t.value()).toEqual(['b', 'a']);
});

it('shows an error once the value is wrong', () => {
  const t = setUp(Dropdown, 'a', {
    validate: (value) => (value === 'b' ? 'Not this one' : undefined),
  });
  t.pick('b');
  expect(document.body.textContent).toContain('Not this one');
});
