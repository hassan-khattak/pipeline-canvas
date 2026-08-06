// llmNode.js

import { Position } from 'reactflow';
import { BaseNode } from './baseNode';

export const LLMNode = ({ id, data }) => {

  return (
    <BaseNode
      id={id}
      data={data}
      title="LLM"
      category="processor"
      handles={[
        { id: 'system', label: 'System', type: 'target', position: Position.Left, style: { top: `${100/3}%` } },
        { id: 'prompt', label: 'Prompt', type: 'target', position: Position.Left, style: { top: `${200/3}%` } },
        { id: 'response', label: 'Response', type: 'source', position: Position.Right },
      ]}
    >
      <span>This is a LLM.</span>
    </BaseNode>
  );
}
