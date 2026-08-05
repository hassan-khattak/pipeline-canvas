import { InputNode } from './inputNode';
import { LLMNode } from './llmNode';
import { OutputNode } from './outputNode';
import { TextNode } from './textNode';
import { demonstrationNodeDefinitions } from './demonstrationNodes';

export const nodeDefinitions = [
  {
    type: 'customInput',
    title: 'Input',
    category: 'input',
    component: InputNode,
    initialData: (id) => ({
      id,
      nodeType: 'customInput',
      inputName: id.replace('customInput-', 'input_'),
      inputType: 'Text',
    }),
  },
  {
    type: 'llm',
    title: 'LLM',
    category: 'processor',
    component: LLMNode,
    initialData: (id) => ({ id, nodeType: 'llm' }),
  },
  {
    type: 'customOutput',
    title: 'Output',
    category: 'output',
    component: OutputNode,
    initialData: (id) => ({
      id,
      nodeType: 'customOutput',
      outputName: id.replace('customOutput-', 'output_'),
      outputType: 'Text',
    }),
  },
  {
    type: 'text',
    title: 'Text',
    category: 'text',
    component: TextNode,
    initialData: (id) => ({ id, nodeType: 'text', text: '{{input}}' }),
  },
  ...demonstrationNodeDefinitions,
];

const definitionsByType = Object.fromEntries(
  nodeDefinitions.map((definition) => [definition.type, definition])
);

export const nodeTypes = Object.fromEntries(
  nodeDefinitions.map(({ type, component }) => [type, component])
);

export const toolbarNodes = nodeDefinitions.map(({ type, title, category }) => ({
  type,
  label: title,
  category,
}));

export const getNodeDefinition = (type) => definitionsByType[type] ?? null;

export const parseNodeType = (serializedPayload) => {
  if (!serializedPayload) {
    return null;
  }

  try {
    const payload = JSON.parse(serializedPayload);
    const type = payload?.nodeType;

    return typeof type === 'string' && getNodeDefinition(type) ? type : null;
  } catch {
    return null;
  }
};

export const createRegisteredNode = ({ id, type, position }) => {
  const definition = getNodeDefinition(type);

  if (!definition) {
    return null;
  }

  return {
    id,
    type,
    position,
    data: definition.initialData(id),
  };
};
