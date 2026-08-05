import { fireEvent, render, screen } from '@testing-library/react';
import { DraggableNode } from './draggableNode';
import { PipelineToolbar } from './toolbar';

describe('PipelineToolbar', () => {
  it('renders all registered nodes in registry order', () => {
    render(<PipelineToolbar />);

    expect(screen.getAllByText(/Input|LLM|Output|Text|API|Filter|Merge|Note|Database/).map((element) => element.textContent))
      .toEqual(['Input', 'LLM', 'Output', 'Text', 'API', 'Filter', 'Merge', 'Note', 'Database']);
  });
});

describe('DraggableNode', () => {
  it('writes the registered node type to the React Flow drag payload', () => {
    const setData = jest.fn();
    const dataTransfer = { setData, effectAllowed: '' };
    render(<DraggableNode type="text" label="Text" />);

    const draggable = screen.getByText('Text').parentElement;
    fireEvent.dragStart(draggable, { dataTransfer });

    expect(setData).toHaveBeenCalledWith(
      'application/reactflow',
      JSON.stringify({ nodeType: 'text' })
    );
    expect(dataTransfer.effectAllowed).toBe('move');
    expect(draggable).toHaveStyle({ cursor: 'grabbing' });

    fireEvent.dragEnd(draggable, { dataTransfer });
    expect(draggable).toHaveStyle({ cursor: 'grab' });
  });
});
