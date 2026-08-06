import { fireEvent, render, screen } from '@testing-library/react';
import { useStore } from '../store';
import { demonstrationNodeDefinitions } from './demonstrationNodes';

jest.mock('reactflow', () => {
  const React = require('react');

  return {
    Handle: ({ id, type, position }) => React.createElement('span', {
      'data-testid': `handle-${id}`,
      'data-handle-type': type,
      'data-position': position,
    }),
    Position: { Left: 'left', Right: 'right' },
    addEdge: jest.fn(),
    applyEdgeChanges: jest.fn(),
    applyNodeChanges: jest.fn(),
    MarkerType: { Arrow: 'arrow' },
  };
});

const definitionsByType = Object.fromEntries(
  demonstrationNodeDefinitions.map((definition) => [definition.type, definition])
);

const renderNode = (type) => {
  const definition = definitionsByType[type];
  const id = `${type}-1`;
  const data = definition.initialData(id);
  const Component = definition.component;
  useStore.setState({ nodeIDs: {}, edges: [], nodes: [{ id, type, data }] });

  render(<Component id={id} data={data} />);
  return { id, data };
};

const expectHandle = (id, type, position) => {
  expect(screen.getByTestId(`handle-${id}`)).toHaveAttribute('data-handle-type', type);
  expect(screen.getByTestId(`handle-${id}`)).toHaveAttribute('data-position', position);
};

describe('demonstration nodes', () => {
  it('renders and updates the API node', () => {
    const { id } = renderNode('api');

    expect(screen.getByText('API')).toBeInTheDocument();
    expect(screen.getByTestId(`node-${id}`)).toHaveClass('base-node--integration');
    expect(screen.getByLabelText('Method')).toHaveValue('GET');
    expect(screen.getByLabelText('Endpoint')).toHaveValue('https://api.example.com');
    expectHandle(`${id}-request`, 'target', 'left');
    expectHandle(`${id}-response`, 'source', 'right');

    fireEvent.change(screen.getByLabelText('Method'), { target: { value: 'POST' } });
    fireEvent.change(screen.getByLabelText('Endpoint'), { target: { value: 'https://example.test/items' } });
    expect(useStore.getState().nodes[0].data).toEqual(expect.objectContaining({
      method: 'POST',
      endpoint: 'https://example.test/items',
    }));
  });

  it('renders and updates the Filter node with multiple inputs and outputs', () => {
    const { id } = renderNode('filter');

    expect(screen.getByTestId(`node-${id}`)).toHaveClass('base-node--processor');
    expect(screen.getByLabelText('Operator')).toHaveValue('equals');
    expect(screen.getByLabelText('Compare value')).toHaveValue('');
    expectHandle(`${id}-data`, 'target', 'left');
    expectHandle(`${id}-condition`, 'target', 'left');
    expectHandle(`${id}-matched`, 'source', 'right');
    expectHandle(`${id}-unmatched`, 'source', 'right');

    fireEvent.change(screen.getByLabelText('Operator'), { target: { value: 'contains' } });
    fireEvent.change(screen.getByLabelText('Compare value'), { target: { value: 'active' } });
    expect(useStore.getState().nodes[0].data).toEqual(expect.objectContaining({
      operator: 'contains',
      value: 'active',
    }));
  });

  it('renders and updates the Merge node with two inputs', () => {
    const { id } = renderNode('merge');

    expect(screen.getByTestId(`node-${id}`)).toHaveClass('base-node--processor');
    expect(screen.getByLabelText('Strategy')).toHaveValue('append');
    expectHandle(`${id}-first`, 'target', 'left');
    expectHandle(`${id}-second`, 'target', 'left');
    expectHandle(`${id}-merged`, 'source', 'right');

    fireEvent.change(screen.getByLabelText('Strategy'), { target: { value: 'object' } });
    expect(useStore.getState().nodes[0].data.strategy).toBe('object');
  });

  it('renders an editable Note node without Handles', () => {
    const { id } = renderNode('note');

    expect(screen.getByTestId(`node-${id}`)).toHaveClass('base-node--utility');
    expect(screen.getByLabelText('Note')).toHaveValue('');
    expect(screen.queryAllByTestId(/^handle-/)).toHaveLength(0);

    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Review this pipeline.' } });
    expect(useStore.getState().nodes[0].data.note).toBe('Review this pipeline.');
  });

  it('renders and updates the Database node', () => {
    const { id } = renderNode('database');

    expect(screen.getByTestId(`node-${id}`)).toHaveClass('base-node--integration');
    expect(screen.getByLabelText('Database')).toHaveValue('PostgreSQL');
    expect(screen.getByLabelText('Operation')).toHaveValue('Query');
    expectHandle(`${id}-query`, 'target', 'left');
    expectHandle(`${id}-result`, 'source', 'right');

    fireEvent.change(screen.getByLabelText('Database'), { target: { value: 'MongoDB' } });
    fireEvent.change(screen.getByLabelText('Operation'), { target: { value: 'Insert' } });
    expect(useStore.getState().nodes[0].data).toEqual(expect.objectContaining({
      database: 'MongoDB',
      operation: 'Insert',
    }));
  });

  it('builds all five nodes through the configuration factory', () => {
    expect(demonstrationNodeDefinitions.map(({ type }) => type)).toEqual([
      'api', 'filter', 'merge', 'note', 'database',
    ]);
    demonstrationNodeDefinitions.forEach((definition) => {
      expect(definition.component.displayName).toBe(`${definition.title.replace(/\s+/g, '')}Node`);
      expect(definition.initialData(`${definition.type}-1`)).toEqual(expect.objectContaining({
        id: `${definition.type}-1`,
        nodeType: definition.type,
      }));
    });
  });
});
