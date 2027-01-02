import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as semantic from 'semantic-ui-react';
import { afterEach, expect, it, vi } from 'vitest';
import { Button, ButtonGroup } from './Button';
import { Icon } from './Icon';

afterEach(cleanup);

// The tags, attributes and texts; the order of classes and attributes makes no
// difference.
const describeNode = (node) =>
  node.nodeType === Node.TEXT_NODE
    ? node.data
    : [
        node.tagName,
        Object.fromEntries(
          [...node.attributes].map(({ name, value }) => [
            name,
            name === 'class' ? [...node.classList].sort() : value,
          ])
        ),
        [...node.childNodes].map(describeNode),
      ];
const elements = (element) => describeNode(render(element).container);

it.each([
  ['text', (S) => <S.Button>OK</S.Button>],
  ['a color', (S) => <S.Button color="blue" type="button" id="a" />],
  ['primary', (S) => <S.Button primary data-testid="b" />],
  ['positive', (S) => <S.Button positive content="Save" />],
  ['negative', (S) => <S.Button negative style={{ margin: '1px' }} />],
  ['disabled', (S) => <S.Button disabled>OK</S.Button>],
  ['loading', (S) => <S.Button loading disabled size="mini" />],
  ['basic', (S) => <S.Button basic compact size="mini" />],
  ['an icon', (S) => <S.Button icon="file image outline" size="mini" />],
  [
    'an icon as a child',
    (S) => (
      <S.Button icon className="own">
        <S.Icon name="minus" />
      </S.Button>
    ),
  ],
  ['toggle, off', (S) => <S.Button toggle active={false} />],
  ['toggle, on', (S) => <S.Button toggle active />],
  [
    'a label of a file input',
    (S) => (
      <S.Button as="label" htmlFor="file" type="button">
        Open
      </S.Button>
    ),
  ],
  [
    'a group',
    (S) => (
      <S.ButtonGroup>
        <S.Button active>1</S.Button>
        <S.Button>2</S.Button>
      </S.ButtonGroup>
    ),
  ],
  ['only an icon', (S) => <S.Icon name="eye" />],
  ['a large icon', (S) => <S.Icon name="file" size="huge" className="own" />],
  ['an icon with a label', (S) => <S.Icon name="eye" aria-label="Link" />],
])('makes the same elements as semantic-ui-react: %s', (_, build) => {
  expect(elements(build({ Button, ButtonGroup, Icon }))).toEqual(
    elements(build(semantic))
  );
});

it('takes clicks unless it is disabled', () => {
  const onClick = vi.fn();
  const view = render(<Button onClick={onClick}>OK</Button>);
  fireEvent.click(screen.getByRole('button'));
  expect(onClick).toHaveBeenCalledOnce();
  view.rerender(
    <Button disabled onClick={onClick}>
      OK
    </Button>
  );
  fireEvent.click(screen.getByRole('button'));
  expect(onClick).toHaveBeenCalledOnce();
});
