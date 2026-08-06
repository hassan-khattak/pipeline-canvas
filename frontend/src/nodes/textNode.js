// textNode.js

import { Position } from 'reactflow';
import { BaseNode } from './baseNode';

export const TextNode = ({ id, data }) => {
  return (
    <BaseNode
      id={id}
      data={data}
      title="Text"
      category="text"
      fields={[{ name: 'text', label: 'Text', defaultValue: '{{input}}' }]}
      handles={[{ id: 'output', label: 'Text', type: 'source', position: Position.Right }]}
    />
  );
}
