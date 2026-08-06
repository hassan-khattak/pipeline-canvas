import { fireEvent, render, screen } from '@testing-library/react';
import { DraggableNode } from './draggableNode';
import { PipelineToolbar } from './toolbar';

describe('PipelineToolbar', () => {
  it('renders all registered nodes in registry order', () => {
    render(<PipelineToolbar />);

    expect(screen.getByRole('complementary', { name: 'Build your pipeline' })).toBeInTheDocument();
    expect(screen.getByText('Node library')).toBeInTheDocument();
    expect(screen.getByText('Drag a node onto the canvas to add it.')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Available pipeline nodes' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((item) => (
      item.querySelector('.node-catalog-card__label').textContent
    ))).toEqual(['Input', 'LLM', 'Output', 'Text', 'API', 'Filter', 'Merge', 'Note', 'Database']);
  });

  it('forwards category and accessible drag semantics to every registry item', () => {
    render(<PipelineToolbar />);

    const input = screen.getByRole('listitem', { name: 'Input node. Drag to the pipeline canvas.' });
    const api = screen.getByRole('listitem', { name: 'API node. Drag to the pipeline canvas.' });
    const note = screen.getByRole('listitem', { name: 'Note node. Drag to the pipeline canvas.' });

    expect(input).toHaveAttribute('data-category', 'input');
    expect(input).toHaveClass('node-catalog-card--input');
    expect(input).toHaveAttribute('tabindex', '0');
    expect(api).toHaveAttribute('data-category', 'integration');
    expect(note).toHaveAttribute('data-category', 'utility');
    expect(screen.getAllByRole('listitem')).toHaveLength(9);
  });
});

describe('DraggableNode', () => {
  it('writes the registered node type to the React Flow drag payload', () => {
    const setData = jest.fn();
    const dataTransfer = { setData, effectAllowed: '' };
    render(<DraggableNode type="text" label="Text" category="text" />);

    const draggable = screen.getByRole('listitem', { name: 'Text node. Drag to the pipeline canvas.' });
    fireEvent.dragStart(draggable, { dataTransfer });

    expect(setData).toHaveBeenCalledWith(
      'application/reactflow',
      JSON.stringify({ nodeType: 'text' })
    );
    expect(dataTransfer.effectAllowed).toBe('move');
    expect(draggable).toHaveClass('node-catalog-card--dragging');

    fireEvent.dragEnd(draggable, { dataTransfer });
    expect(draggable).not.toHaveClass('node-catalog-card--dragging');
  });

  it('uses a neutral marker for an unrecognized presentation category', () => {
    render(<DraggableNode type="custom" label="Custom" category="unrecognized" />);

    expect(screen.getByText('NODE')).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: 'Custom node. Drag to the pipeline canvas.' }))
      .toHaveClass('node-catalog-card--unrecognized');
  });
});
