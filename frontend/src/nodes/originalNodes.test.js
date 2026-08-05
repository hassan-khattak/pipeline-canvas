import { fireEvent, render, screen } from '@testing-library/react';
import { useStore } from '../store';
import { InputNode } from './inputNode';
import { LLMNode } from './llmNode';
import { OutputNode } from './outputNode';
import { TextNode } from './textNode';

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

const renderStoredNode = (id, Component, data = {}) => {
  useStore.setState({ nodeIDs: {}, edges: [], nodes: [{ id, data }] });
  return render(<Component id={id} data={data} />);
};

describe('original nodes', () => {
  it('renders Input defaults and persists its fields', () => {
    renderStoredNode('customInput-2', InputNode);

    expect(screen.getByText('Input')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('input_2');
    expect(screen.getByLabelText('Type')).toHaveValue('Text');
    expect(screen.getByTestId('handle-customInput-2-value')).toHaveAttribute('data-handle-type', 'source');
    expect(screen.getByTestId('handle-customInput-2-value')).toHaveAttribute('data-position', 'right');

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Documents' } });
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'File' } });
    expect(useStore.getState().nodes[0].data).toEqual({ inputName: 'Documents', inputType: 'File' });
  });

  it('renders Output defaults, options, and target Handle', () => {
    renderStoredNode('customOutput-3', OutputNode);

    expect(screen.getByText('Output')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('output_3');
    expect(screen.getByLabelText('Type')).toHaveValue('Text');
    expect(screen.getByRole('option', { name: 'Image' })).toHaveValue('File');
    expect(screen.getByTestId('handle-customOutput-3-value')).toHaveAttribute('data-handle-type', 'target');
    expect(screen.getByTestId('handle-customOutput-3-value')).toHaveAttribute('data-position', 'left');
  });

  it('renders LLM custom content and all three Handles', () => {
    renderStoredNode('llm-1', LLMNode);

    expect(screen.getByText('LLM')).toBeInTheDocument();
    expect(screen.getByText('This is a LLM.')).toBeInTheDocument();
    expect(screen.getByTestId('handle-llm-1-system')).toHaveAttribute('data-handle-type', 'target');
    expect(screen.getByTestId('handle-llm-1-prompt')).toHaveAttribute('data-handle-type', 'target');
    expect(screen.getByTestId('handle-llm-1-response')).toHaveAttribute('data-handle-type', 'source');
  });

  it('renders Text default and persists edits', () => {
    renderStoredNode('text-1', TextNode);

    expect(screen.getAllByText('Text')).toHaveLength(2);
    expect(screen.getByLabelText('Text')).toHaveValue('{{input}}');
    expect(screen.getByTestId('handle-text-1-output')).toHaveAttribute('data-handle-type', 'source');

    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'Updated text' } });
    expect(useStore.getState().nodes[0].data.text).toBe('Updated text');
  });

  it('uses saved data and tolerates omitted data for every original node', () => {
    const { unmount } = renderStoredNode('customInput-1', InputNode, { inputName: 'Saved input', inputType: 'File' });
    expect(screen.getByLabelText('Name')).toHaveValue('Saved input');
    expect(screen.getByLabelText('Type')).toHaveValue('File');
    unmount();

    expect(() => render(<OutputNode id="customOutput-1" />)).not.toThrow();
    expect(() => render(<LLMNode id="llm-1" />)).not.toThrow();
    expect(() => render(<TextNode id="text-1" />)).not.toThrow();
  });
});
