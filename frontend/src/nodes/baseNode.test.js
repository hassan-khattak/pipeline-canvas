import { fireEvent, render, screen } from '@testing-library/react';
import { Position } from 'reactflow';
import { useStore } from '../store';
import { BaseNode } from './baseNode';

jest.mock('reactflow', () => {
  const React = require('react');

  return {
    Handle: ({ id, type, position, style, ...props }) => React.createElement('span', {
      'data-testid': `handle-${id}`,
      'data-handle-type': type,
      'data-position': position,
      style,
      'aria-label': props['aria-label'],
      title: props.title,
    }),
    Position: { Left: 'left', Right: 'right' },
    addEdge: jest.fn(),
    applyEdgeChanges: jest.fn(),
    applyNodeChanges: jest.fn(),
    MarkerType: { Arrow: 'arrow' },
  };
});

describe('BaseNode', () => {
  beforeEach(() => {
    useStore.setState({
      nodeIDs: {},
      edges: [],
      nodes: [{ id: 'example-1', data: {} }],
    });
  });

  it('renders shared content and stable handle attributes', () => {
    render(
      <BaseNode
        id="example-1"
        title="Example"
        description="Example description"
        handles={[
          { id: 'input', label: 'Incoming value', type: 'target', position: Position.Left, style: { top: '40%' } },
          { id: 'output', label: 'Result', type: 'source', position: Position.Right },
          { id: 'raw', type: 'source', position: Position.Right },
        ]}
      >
        <span>Custom content</span>
      </BaseNode>
    );

    expect(screen.getByText('Example')).toBeInTheDocument();
    expect(screen.getByText('Example description')).toBeInTheDocument();
    expect(screen.getByText('Custom content')).toBeInTheDocument();
    expect(screen.getByTestId('handle-example-1-input')).toHaveAttribute('data-handle-type', 'target');
    expect(screen.getByTestId('handle-example-1-input')).toHaveAttribute('data-position', 'left');
    expect(screen.getByTestId('handle-example-1-input')).toHaveAccessibleName('Input handle: Incoming value');
    expect(screen.getByTestId('handle-example-1-input')).toHaveAttribute('title', 'Incoming value');
    expect(screen.getByTestId('handle-example-1-input')).toHaveStyle({ top: '40%' });
    expect(screen.getByTestId('handle-example-1-output')).toHaveAttribute('data-position', 'right');
    expect(screen.getByTestId('handle-example-1-output')).toHaveAccessibleName('Output handle: Result');
    expect(screen.getByTestId('handle-example-1-raw')).toHaveAccessibleName('Output handle: raw');
    expect(screen.getByTestId('handle-example-1-raw')).toHaveAttribute('title', 'raw');
    expect(screen.queryByText('Incoming value')).not.toBeInTheDocument();
    expect(screen.queryByText('Result')).not.toBeInTheDocument();
    expect(screen.getByTestId('node-example-1')).toHaveClass('base-node--default');
  });

  it('renders accessible field types and persists normalized values', () => {
    const fields = [
      { name: 'name', label: 'Name', defaultValue: 'Untitled' },
      { name: 'mode', label: 'Mode', type: 'select', defaultValue: 'fast', options: ['fast', { label: 'Careful', value: 'safe' }] },
      { name: 'notes', label: 'Notes', type: 'textarea', defaultValue: '', rows: 4 },
      { name: 'summary', label: 'Summary', type: 'textarea' },
      { name: 'limit', label: 'Limit', type: 'number', defaultValue: 1 },
    ];
    render(<BaseNode id="example-1" title="Example" fields={fields} />);

    expect(screen.getByLabelText('Name')).toHaveValue('Untitled');
    expect(screen.getByLabelText('Mode')).toHaveValue('fast');
    expect(screen.getByLabelText('Notes')).toHaveAttribute('rows', '4');
    expect(screen.getByLabelText('Summary')).toHaveValue('');
    expect(screen.getByLabelText('Summary')).toHaveAttribute('rows', '3');
    expect(screen.getByRole('option', { name: 'Careful' })).toHaveValue('safe');

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Renamed' } });
    fireEvent.change(screen.getByLabelText('Mode'), { target: { value: 'safe' } });
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'Remember this' } });
    fireEvent.change(screen.getByLabelText('Limit'), { target: { value: '12' } });

    expect(useStore.getState().nodes[0].data).toEqual({
      name: 'Renamed',
      mode: 'safe',
      notes: 'Remember this',
      limit: 12,
    });

    fireEvent.change(screen.getByLabelText('Limit'), { target: { value: '' } });
    expect(useStore.getState().nodes[0].data.limit).toBe('');
  });

  it('uses incoming node data instead of field defaults', () => {
    render(
      <BaseNode
        id="example-1"
        title="Example"
        data={{ name: 'Saved value' }}
        fields={[{ name: 'name', label: 'Name', defaultValue: 'Default value' }]}
      />
    );

    expect(screen.getByLabelText('Name')).toHaveValue('Saved value');
  });

  it('supports calculated shell and field presentation without changing shared markup', () => {
    render(
      <BaseNode
        id="example-1"
        title="Example"
        className="special-node"
        style={{ width: 360 }}
        fields={[{
          name: 'notes',
          label: 'Notes',
          type: 'textarea',
          controlClassName: 'special-control',
          controlStyle: { height: 120 },
        }]}
      />
    );

    expect(screen.getByTestId('node-example-1')).toHaveClass('base-node', 'special-node');
    expect(screen.getByTestId('node-example-1')).toHaveStyle({ width: '360px' });
    expect(screen.getByLabelText('Notes')).toHaveClass('base-node__control', 'special-control');
    expect(screen.getByLabelText('Notes')).toHaveStyle({ height: '120px' });
  });
});
