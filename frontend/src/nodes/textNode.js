// textNode.js

import { useEffect } from 'react';
import { Position, useUpdateNodeInternals } from 'reactflow';
import { BaseNode } from './baseNode';
import {
  calculateHandlePositions,
  calculateTextDimensions,
  createVariableHandleSuffix,
  extractTextVariables,
} from './textNodeUtils';

const DEFAULT_TEXT = '{{input}}';

export const TextNode = ({ id, data }) => {
  const updateNodeInternals = useUpdateNodeInternals();
  const text = data?.text ?? DEFAULT_TEXT;
  const { width, textareaHeight, isHeightClamped } = calculateTextDimensions(text);
  const variables = extractTextVariables(text);
  const handlePositions = calculateHandlePositions(variables.length);
  const variableLayoutKey = variables.join('|');
  const handles = variables.map((variable, index) => ({
    id: createVariableHandleSuffix(variable),
    label: variable,
    type: 'target',
    position: Position.Left,
    style: { top: `${handlePositions[index]}%` },
  }));

  handles.push({ id: 'output', label: 'Text', type: 'source', position: Position.Right });

  useEffect(() => {
    updateNodeInternals(id);
  }, [id, width, textareaHeight, variableLayoutKey, updateNodeInternals]);

  return (
    <BaseNode
      id={id}
      data={data}
      title="Text"
      category="text"
      className="text-node"
      style={{ width }}
      fields={[{
        name: 'text',
        label: 'Text',
        type: 'textarea',
        defaultValue: DEFAULT_TEXT,
        rows: 1,
        controlClassName: `text-node__textarea${isHeightClamped ? ' text-node__textarea--scrollable' : ''}`,
        controlStyle: { height: textareaHeight },
      }]}
      handles={handles}
    />
  );
};
