import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { __project } from 'reactflow';
import { useStore } from './store';
import { PipelineUI } from './ui';

jest.mock('reactflow', () => {
  const React = require('react');
  const project = jest.fn(({ x, y }) => ({ x: x + 10, y: y + 20 }));

  const ReactFlow = ({ children, className, connectionLineStyle, connectionLineType, onDragOver, onDrop, onInit }) => {
    React.useEffect(() => {
      onInit({ project });
    }, [onInit]);

    return React.createElement(
      'div',
      {
        'data-testid': 'react-flow',
        'data-class-name': className,
        'data-connection-line-type': connectionLineType,
        'data-connection-stroke': connectionLineStyle?.stroke,
        onDragOver,
        onDrop,
      },
      children
    );
  };

  return {
    __esModule: true,
    default: ReactFlow,
    __project: project,
    Background: ({ color, gap, size }) => React.createElement('div', {
      'data-testid': 'flow-background',
      'data-color': color,
      'data-gap': gap,
      'data-size': size,
    }),
    Controls: ({ showInteractive }) => React.createElement('div', {
      'data-testid': 'flow-controls',
      'data-show-interactive': String(showInteractive),
    }),
    MiniMap: ({ maskColor, pannable, zoomable }) => React.createElement('div', {
      'data-testid': 'flow-minimap',
      'data-mask-color': maskColor,
      'data-pannable': String(pannable),
      'data-zoomable': String(zoomable),
    }),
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

  it('renders a labeled, configured empty workspace', () => {
    render(<PipelineUI />);

    expect(screen.getByRole('region', { name: 'Pipeline canvas' })).toHaveClass('pipeline-canvas');
    expect(screen.getByText('Start building your pipeline')).toBeInTheDocument();
    expect(screen.getByTestId('react-flow')).toHaveAttribute('data-class-name', 'pipeline-flow');
    expect(screen.getByTestId('react-flow')).toHaveAttribute('data-connection-line-type', 'smoothstep');
    expect(screen.getByTestId('react-flow')).toHaveAttribute('data-connection-stroke', '#635bff');
    expect(screen.getByTestId('flow-background')).toHaveAttribute('data-color', '#c9cce2');
    expect(screen.getByTestId('flow-background')).toHaveAttribute('data-gap', '20');
    expect(screen.getByTestId('flow-controls')).toHaveAttribute('data-show-interactive', 'false');
    expect(screen.getByTestId('flow-minimap')).toHaveAttribute('data-pannable', 'true');
    expect(screen.getByTestId('flow-minimap')).toHaveAttribute('data-zoomable', 'true');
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
    expect(screen.queryByText('Start building your pipeline')).not.toBeInTheDocument();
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
