// textNode.js

import { Position } from 'reactflow';
import { BaseNode } from './baseNode';
import { calculateTextDimensions } from './textNodeUtils';

const DEFAULT_TEXT = '{{input}}';

export const TextNode = ({ id, data }) => {
  const text = data?.text ?? DEFAULT_TEXT;
  const { width, textareaHeight } = calculateTextDimensions(text);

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
        controlClassName: 'text-node__textarea',
        controlStyle: { height: textareaHeight },
      }]}
      handles={[{ id: 'output', label: 'Text', type: 'source', position: Position.Right }]}
    />
  );
}
