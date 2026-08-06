// inputNode.js

import { Position } from 'reactflow';
import { BaseNode } from './baseNode';

export const InputNode = ({ id, data }) => {
  return (
    <BaseNode
      id={id}
      data={data}
      title="Input"
      category="input"
      fields={[
        { name: 'inputName', label: 'Name', defaultValue: id.replace('customInput-', 'input_') },
        { name: 'inputType', label: 'Type', type: 'select', defaultValue: 'Text', options: ['Text', 'File'] },
      ]}
      handles={[{ id: 'value', label: 'Value', type: 'source', position: Position.Right }]}
    />
  );
}
