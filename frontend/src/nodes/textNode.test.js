import { fireEvent, render, screen } from '@testing-library/react';
import { useStore } from '../store';
import { TextNode } from './textNode';

const mockUpdateNodeInternals = jest.fn();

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
    useUpdateNodeInternals: () => mockUpdateNodeInternals,
  };
});

const renderTextNode = (data = {}) => {
  useStore.setState({ nodeIDs: {}, edges: [], nodes: [{ id: 'text-1', data }] });
  return render(<TextNode id="text-1" data={data} />);
};

const variableHandle = (variable) => screen.queryByTestId(`handle-text-1-variable-${encodeURIComponent(variable)}`);

const StoreBackedTextNode = () => {
  const data = useStore((state) => state.nodes.find((node) => node.id === 'text-1')?.data);
  return <TextNode id="text-1" data={data} />;
};

describe('TextNode variable Handles', () => {
  beforeEach(() => {
    mockUpdateNodeInternals.mockClear();
  });

  it('renders the default variable as a target alongside the existing output', () => {
    renderTextNode();

    expect(variableHandle('input')).toHaveAttribute('data-handle-type', 'target');
    expect(variableHandle('input')).toHaveAttribute('data-position', 'left');
    expect(variableHandle('input')).toHaveAccessibleName('Input handle: input');
    expect(variableHandle('input')).toHaveAttribute('title', 'input');
    expect(screen.getByTestId('handle-text-1-output')).toHaveAttribute('data-handle-type', 'source');
    expect(screen.getByTestId('handle-text-1-output')).toHaveAttribute('data-position', 'right');
  });

  it('renders valid variables once in first-appearance order with stable encoded IDs', () => {
    renderTextNode({ text: '{{second}} {{ $value }} {{second}} {{_first}}' });

    const handles = screen.getAllByTestId(/^handle-text-1-variable-/);
    expect(handles.map((handle) => handle.getAttribute('data-testid'))).toEqual([
      'handle-text-1-variable-second',
      'handle-text-1-variable-%24value',
      'handle-text-1-variable-_first',
    ]);
    expect(variableHandle('$value')).toHaveAccessibleName('Input handle: $value');
  });

  it('ignores invalid and incomplete expressions', () => {
    renderTextNode({ text: '{{user.name}} {{a + b}} {{2value}} {{unfinished' });

    expect(screen.queryAllByTestId(/^handle-text-1-variable-/)).toHaveLength(0);
    expect(screen.getByTestId('handle-text-1-output')).toBeInTheDocument();
  });

  it('places one and many variable Handles in bounded vertical order', () => {
    const { rerender } = renderTextNode({ text: '{{only}}' });

    expect(variableHandle('only')).toHaveStyle({ top: '58%' });

    rerender(<TextNode id="text-1" data={{ text: '{{one}} {{two}} {{three}}' }} />);
    const positions = screen.getAllByTestId(/^handle-text-1-variable-/)
      .map((handle) => Number.parseFloat(handle.style.top));

    expect(positions).toEqual([32, 58, 84]);
  });

  it('adds, renames, reorders, and removes Handles while preserving variable identity', () => {
    const { rerender } = renderTextNode({ text: '{{first}} {{second}}' });
    const originalFirstHandle = variableHandle('first');

    rerender(<TextNode id="text-1" data={{ text: '{{second}} {{first}} {{third}}' }} />);
    expect(screen.getAllByTestId(/^handle-text-1-variable-/).map((handle) => handle.getAttribute('data-testid'))).toEqual([
      'handle-text-1-variable-second',
      'handle-text-1-variable-first',
      'handle-text-1-variable-third',
    ]);
    expect(variableHandle('first').getAttribute('data-testid'))
      .toBe(originalFirstHandle.getAttribute('data-testid'));

    rerender(<TextNode id="text-1" data={{ text: '{{renamed}} {{third}}' }} />);
    expect(variableHandle('first')).not.toBeInTheDocument();
    expect(variableHandle('second')).not.toBeInTheDocument();
    expect(variableHandle('renamed')).toBeInTheDocument();
    expect(variableHandle('third')).toBeInTheDocument();

    rerender(<TextNode id="text-1" data={{ text: 'No variables remain' }} />);
    expect(screen.queryAllByTestId(/^handle-text-1-variable-/)).toHaveLength(0);
  });

  it('refreshes React Flow only when identity, size, or Handle layout changes', () => {
    const { rerender } = renderTextNode({ text: '{{first}}' });

    expect(mockUpdateNodeInternals).toHaveBeenCalledTimes(1);
    expect(mockUpdateNodeInternals).toHaveBeenLastCalledWith('text-1');

    rerender(<TextNode id="text-1" data={{ text: '{{first}}' }} />);
    expect(mockUpdateNodeInternals).toHaveBeenCalledTimes(1);

    rerender(<TextNode id="text-1" data={{ text: '{{first}} plus enough text to grow wider' }} />);
    expect(mockUpdateNodeInternals).toHaveBeenCalledTimes(2);

    rerender(<TextNode id="text-1" data={{ text: '{{first}} {{second}}' }} />);
    expect(mockUpdateNodeInternals).toHaveBeenCalledTimes(3);

    rerender(<TextNode id="text-2" data={{ text: '{{first}} {{second}}' }} />);
    expect(mockUpdateNodeInternals).toHaveBeenCalledTimes(4);
    expect(mockUpdateNodeInternals).toHaveBeenLastCalledWith('text-2');
  });

  it('derives variables without adding duplicate metadata to Zustand', () => {
    renderTextNode({ text: '{{input}} and {{context}}', retained: true });

    expect(useStore.getState().nodes[0].data).toEqual({
      text: '{{input}} and {{context}}',
      retained: true,
    });
  });

  it('updates variable Handles immediately through the controlled Zustand data flow', () => {
    useStore.setState({
      nodeIDs: {},
      edges: [],
      nodes: [{ id: 'text-1', data: { text: 'Start without a variable' } }],
    });
    render(<StoreBackedTextNode />);

    expect(variableHandle('liveInput')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Text'), {
      target: { value: 'Now use {{ liveInput }}' },
    });
    expect(variableHandle('liveInput')).toBeInTheDocument();
    expect(useStore.getState().nodes[0].data.text).toBe('Now use {{ liveInput }}');

    fireEvent.change(screen.getByLabelText('Text'), {
      target: { value: 'Variable removed' },
    });
    expect(variableHandle('liveInput')).not.toBeInTheDocument();
  });
});
