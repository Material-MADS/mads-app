import React, { useLayoutEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { useCombobox, useSelect } from 'downshift';

// A list to select one or several values from. It makes the elements that the
// stylesheet of Semantic UI expects; Downshift does the keys, the focus and
// what a screen reader needs.

// In the production build Downshift tells a change by a number, and the same
// number means something else in the other hook, so tell them by their names.
const namesOf = ({ stateChangeTypes }) =>
  Object.fromEntries(
    Object.entries(stateChangeTypes).map(([name, type]) => [type, name])
  );
const changeNames = {
  search: namesOf(useCombobox),
  plain: namesOf(useSelect),
};

const sameText = (option) => String(option?.text ?? '');
const isDisabled = (option) => Boolean(option?.disabled);
const isEmpty = (value) =>
  value === undefined || value === null || value === '';

const matching = (options, query) => {
  const wanted = query.toLowerCase();
  return options.filter((option) =>
    sameText(option).toLowerCase().includes(wanted)
  );
};

// What differs from Downshift's own behavior.
const adjust = (name, state, changes, { items, multiple, offered }) => {
  switch (name) {
    // The stylesheet shows where the mouse is; only the keys move the
    // highlight, which leaving the list selects.
    case 'ItemMouseMove':
    case 'MenuMouseLeave':
      return state;

    // Downshift clears the selection when the list is closed.
    case 'InputKeyDownEscape':
      return { ...changes, selectedItem: state.selectedItem };

    // Enter selects the first match.
    case 'InputChange':
      return {
        ...changes,
        highlightedIndex: changes.inputValue
          ? matching(offered, changes.inputValue).findIndex(
              (option) => !isDisabled(option)
            )
          : -1,
      };

    case 'InputBlur':
    case 'ToggleButtonBlur': {
      const reached = multiple ? null : items[state.highlightedIndex];
      return { ...changes, selectedItem: reached ?? state.selectedItem };
    }

    // Select one after another.
    case 'ItemClick':
    case 'InputKeyDownEnter':
    case 'ToggleButtonKeyDownEnter':
    case 'ToggleButtonKeyDownSpaceButton': {
      if (!multiple) return changes;
      // The selected one leaves the list; go on with the next one.
      const from = offered.indexOf(changes.selectedItem);
      const rest = offered.filter((_, index) => index !== from);
      return {
        ...changes,
        isOpen: true,
        highlightedIndex:
          from < 0
            ? -1
            : rest.findIndex((o, index) => index >= from && !isDisabled(o)),
      };
    }

    default:
      return changes;
  }
};

const stateReducer =
  ({ names, multiple, offered }) =>
  (state, { type, changes, props: { items } }) => {
    const next = adjust(names[type], state, changes, {
      items,
      multiple,
      offered,
    });
    // However the list closes, the next search starts again.
    return next.isOpen ? next : { ...next, inputValue: '' };
  };

// Opens upward when there is more room.
function useUpward(root, menu, isOpen) {
  const [upward, setUpward] = useState(false);
  useLayoutEffect(() => {
    if (!isOpen) return;
    const { top, bottom } = root.current.getBoundingClientRect();
    const height = menu.current.clientHeight;
    const below = document.documentElement.clientHeight - bottom - height;
    const above = top - height;
    setUpward(below < 0 && above > below);
  }, [root, menu, isOpen]);
  return upward;
}

function Label({ option, onRemove }) {
  return (
    <a
      className="ui label"
      // Not a click on the field, which opens the list.
      onClick={(event) => event.stopPropagation()}
    >
      {option.text}
      <i
        className="delete icon"
        role="button"
        aria-label={`Remove ${sameText(option)}`}
        onClick={(event) => {
          event.stopPropagation();
          onRemove();
        }}
      />
    </a>
  );
}

const useList = (search) => (search ? useCombobox : useSelect);

function List({
  name,
  value,
  options,
  onChange,
  onBlur,
  onFocus,
  placeholder,
  label = placeholder,
  search = false,
  multiple = false,
  disabled = false,
  clearable = false,
  error = false,
  fluid = false,
  id,
  className,
  style,
}) {
  const root = useRef(null);
  const menu = useRef(null);
  const input = useRef(null);
  const sizer = useRef(null);
  const [query, setQuery] = useState('');

  const values = multiple ? value || [] : [];
  const optionOf = (wanted) => options.find((o) => o.value === wanted);
  const selected = multiple ? null : (optionOf(value) ?? null);
  const hasValue = multiple ? values.length > 0 : !isEmpty(value);
  const offered = multiple
    ? options.filter((option) => !values.includes(option.value))
    : options;
  const items = search ? matching(offered, query) : offered;

  const {
    isOpen,
    highlightedIndex,
    openMenu,
    closeMenu,
    toggleMenu,
    getToggleButtonProps,
    getInputProps,
    getMenuProps,
    getItemProps,
  } = useList(search)({
    items,
    selectedItem: selected,
    itemToString: search ? () => '' : sameText,
    itemToKey: (option) => option?.value,
    isItemDisabled: isDisabled,
    stateReducer: stateReducer({
      names: search ? changeNames.search : changeNames.plain,
      multiple,
      offered,
    }),
    onInputValueChange: search
      ? ({ inputValue }) => setQuery(inputValue)
      : undefined,
    onSelectedItemChange: ({ selectedItem }) => {
      if (!selectedItem) return;
      onChange?.(
        multiple ? [...values, selectedItem.value] : selectedItem.value
      );
    },
  });
  const upward = useUpward(root, menu, isOpen);

  // The input is as wide as its text, so that it stays on the line of the
  // labels.
  useLayoutEffect(() => {
    if (!sizer.current) return;
    sizer.current.style.display = 'inline';
    const { width } = sizer.current.getBoundingClientRect();
    sizer.current.removeAttribute('style');
    input.current.style.width = query ? `${Math.ceil(width)}px` : '';
  }, [query]);

  const onKeyDown = (event) => {
    // Escape closes the list and not the dialog around it.
    if (event.key === 'Escape' && isOpen) event.stopPropagation();
    if (event.key === 'Backspace' && search && !query && values.length > 0)
      onChange?.(values.slice(0, -1));
  };
  const stopDownshift = (event) => {
    event.nativeEvent.preventDownshiftDefault = true;
  };

  const toggle = getToggleButtonProps({
    ref: root,
    disabled,
    onKeyDown,
    onClick: stopDownshift,
    'aria-label': label,
    'aria-labelledby': undefined,
  });
  const rootProps = search
    ? { ref: toggle.ref }
    : { ...toggle, disabled: undefined, tabIndex: disabled ? -1 : 0 };

  const shown =
    (isOpen && !multiple && items[highlightedIndex]) || selected || null;

  return (
    <div
      {...rootProps}
      id={id ?? rootProps.id}
      name={name}
      style={style}
      className={classNames(
        'ui selection dropdown',
        {
          'active visible': isOpen,
          disabled,
          error,
          fluid,
          multiple,
          search,
          upward,
        },
        className
      )}
      aria-disabled={disabled}
      onClick={() => {
        if (disabled) return;
        if (!search) {
          root.current.focus();
          toggleMenu();
        } else if (isOpen) input.current.focus();
        else openMenu();
      }}
      onMouseDown={(event) => {
        // Keep the focus in the input.
        if (search && ![input.current, menu.current].includes(event.target))
          event.preventDefault();
      }}
      onFocus={onFocus && (() => onFocus())}
      onBlur={(event) => {
        rootProps.onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) onBlur?.();
      }}
    >
      {values.map((v) => {
        const option = optionOf(v);
        return (
          option && (
            <Label
              key={v}
              option={option}
              onRemove={() => onChange?.(values.filter((other) => other !== v))}
            />
          )
        );
      })}
      {search && (
        <input
          {...getInputProps({
            ref: input,
            disabled,
            onKeyDown,
            onClick: stopDownshift,
            'aria-label': label ?? name,
          })}
          className="search"
          type="text"
        />
      )}
      {search && multiple && (
        <span className="sizer" ref={sizer}>
          {query}
        </span>
      )}
      <div
        className={classNames('divider text', {
          default: placeholder && !hasValue,
          filtered: query,
        })}
      >
        {shown ? shown.text : placeholder}
      </div>
      <i
        aria-hidden="true"
        className={classNames('dropdown icon', {
          clear: clearable && hasValue,
        })}
        onClick={(event) => {
          event.stopPropagation();
          if (disabled) return;
          if (clearable && hasValue) {
            // Leaving an open list would select the highlighted one again.
            closeMenu();
            onChange?.(multiple ? [] : '');
          } else toggleMenu();
        }}
      />
      <div
        {...getMenuProps({ ref: menu, 'aria-label': label ?? name })}
        // Not a click on the field, which would open the list again.
        onClick={(event) => event.stopPropagation()}
        className={classNames('menu transition', { visible: isOpen })}
      >
        {isOpen &&
          items.map((option, index) => (
            <div
              {...getItemProps({ item: option, index })}
              key={option.key ?? option.value}
              style={option.style}
              className={classNames('item', {
                active: option.value === value,
                disabled: option.disabled,
                selected: index === highlightedIndex,
              })}
            >
              {option.children ?? <span className="text">{option.text}</span>}
            </div>
          ))}
        {isOpen && search && items.length === 0 && (
          <div className="message">No results found.</div>
        )}
      </div>
    </div>
  );
}

const noOptions = [];

export default function Dropdown({ options = noOptions, ...props }) {
  // The two kinds use different hooks, so they must not change into each other.
  return (
    <List
      key={props.search ? 'search' : 'plain'}
      {...props}
      options={options}
      search={Boolean(props.search)}
    />
  );
}
