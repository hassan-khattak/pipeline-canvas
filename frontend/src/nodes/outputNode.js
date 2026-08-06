// outputNode.js

import { Position } from 'reactflow';
import { BaseNode } from './baseNode';

export const OutputNode = ({ id, data }) => {
  return (
    <BaseNode
      id={id}
      data={data}
      title="Output"
      category="output"
      fields={[
        { name: 'outputName', label: 'Name', defaultValue: id.replace('customOutput-', 'output_') },
        {
          name: 'outputType',
          label: 'Type',
          type: 'select',
          defaultValue: 'Text',
          options: ['Text', { label: 'Image', value: 'File' }],
        },
      ]}
      handles={[{ id: 'value', label: 'Value', type: 'target', position: Position.Left }]}
    />
  );
}
