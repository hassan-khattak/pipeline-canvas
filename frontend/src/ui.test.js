import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { __project } from 'reactflow';
import { useStore } from './store';
import { PipelineUI } from './ui';

jest.mock('reactflow', () => {
  const React = require('react');
  const project = jest.fn(({ x, y }) => ({ x: x + 10, y: y + 20 }));

  const ReactFlow = ({ children, onDragOver, onDrop, onInit }) => {
    React.useEffect(() => {
      onInit({ project });
    }, [onInit]);

    return React.createElement(
      'div',
      { 'data-testid': 'react-flow', onDragOver, onDrop },
      children
    );
  };

  return {
    __esModule: true,
    default: ReactFlow,
    __project: project,
    Background: () => null,
    Controls: () => null,
    MiniMap: () => null,
    Handle: () => null,
    Position: { Left: 'left', Right: 'right' },
    MarkerType: { Arrow: 'arrow' },
    addEdge: jest.fn((connection, edges) => [...edges, connection]),
    applyEdgeChanges: jest.fn((changes, edges) => edges),
    applyNodeChanges: jest.fn((changes, nodes) => nodes),
  };
});

const dataTransferFor = (payload) => ({
  dropEffect: 'none',
  getData: jest.fn(() => payload),
});

describe('PipelineUI registry integration', () => {
  beforeEach(() => {
    __project.mockClear();
    __project.mockImplementation(({ x, y }) => ({ x: x + 10, y: y + 20 }));
    useStore.setState({ nodeIDs: {}, nodes: [], edges: [] });
  });

  it('projects and creates a registered node from valid drag data', async () => {
    render(<PipelineUI />);
    const canvas = screen.getByTestId('react-flow');
    const dataTransfer = dataTransferFor(JSON.stringify({ nodeType: 'text' }));

    await waitFor(() => expect(canvas).toBeInTheDocument());
    const dropEvent = createEvent.drop(canvas);
    Object.defineProperties(dropEvent, {
      clientX: { value: 40 },
      clientY: { value: 60 },
      dataTransfer: { value: dataTransfer },
    });
    fireEvent(canvas, dropEvent);

    expect(dataTransfer.getData).toHaveBeenCalledWith('application/reactflow');
    expect(__project).toHaveBeenCalledWith({ x: 40, y: 60 });
    expect(useStore.getState().nodes).toEqual([
      {
        id: 'text-1',
        type: 'text',
        position: { x: 50, y: 80 },
        data: { id: 'text-1', nodeType: 'text', text: '{{input}}' },
      },
    ]);
  });

  it.each(['', 'not-json', JSON.stringify({ nodeType: 'unknown' })])(
    'ignores invalid drag data %p',
    async (payload) => {
      render(<PipelineUI />);
      const canvas = screen.getByTestId('react-flow');

      await waitFor(() => expect(canvas).toBeInTheDocument());
      fireEvent.drop(canvas, { clientX: 10, clientY: 10, dataTransfer: dataTransferFor(payload) });

      expect(useStore.getState().nodes).toEqual([]);
    }
  );

  it('marks drag-over data as movable', () => {
    render(<PipelineUI />);
    const dataTransfer = dataTransferFor('');

    fireEvent.dragOver(screen.getByTestId('react-flow'), { dataTransfer });

    expect(dataTransfer.dropEffect).toBe('move');
  });
});
