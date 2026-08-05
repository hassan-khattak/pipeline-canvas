import {
  createRegisteredNode,
  getNodeDefinition,
  nodeDefinitions,
  nodeTypes,
  parseNodeType,
  toolbarNodes,
} from './nodeRegistry';

describe('node registry', () => {
  const expectedTypes = [
    'customInput', 'llm', 'customOutput', 'text',
    'api', 'filter', 'merge', 'note', 'database',
  ];

  it('contains complete and uniquely typed definitions', () => {
    const types = nodeDefinitions.map(({ type }) => type);

    expect(types).toEqual(expectedTypes);
    expect(new Set(types).size).toBe(nodeDefinitions.length);
    nodeDefinitions.forEach((definition) => {
      expect(definition).toEqual(expect.objectContaining({
        type: expect.any(String),
        title: expect.any(String),
        category: expect.any(String),
        component: expect.any(Function),
        initialData: expect.any(Function),
      }));
    });
  });

  it('derives matching React Flow and toolbar mappings', () => {
    expect(Object.keys(nodeTypes)).toEqual(expectedTypes);
    expect(toolbarNodes.map(({ type }) => type)).toEqual(expectedTypes);
    expect(toolbarNodes.map(({ label }) => label)).toEqual([
      'Input', 'LLM', 'Output', 'Text', 'API', 'Filter', 'Merge', 'Note', 'Database',
    ]);

    nodeDefinitions.forEach(({ type, component }) => {
      expect(nodeTypes[type]).toBe(component);
      expect(getNodeDefinition(type)?.component).toBe(component);
    });
  });

  it('creates registered nodes with position and independent initial data', () => {
    const position = { x: 120, y: 80 };
    const first = createRegisteredNode({ id: 'customInput-1', type: 'customInput', position });
    const second = createRegisteredNode({ id: 'customInput-2', type: 'customInput', position });

    expect(first).toEqual({
      id: 'customInput-1',
      type: 'customInput',
      position,
      data: {
        id: 'customInput-1',
        nodeType: 'customInput',
        inputName: 'input_1',
        inputType: 'Text',
      },
    });
    expect(second.data).not.toBe(first.data);
    expect(second.data.inputName).toBe('input_2');

    first.data.inputType = 'File';
    expect(second.data.inputType).toBe('Text');
  });

  it('returns fresh initial data for every registered node instance', () => {
    nodeDefinitions.forEach(({ type }) => {
      const first = createRegisteredNode({ id: `${type}-1`, type, position: { x: 0, y: 0 } });
      const second = createRegisteredNode({ id: `${type}-2`, type, position: { x: 0, y: 0 } });

      expect(first.data).not.toBe(second.data);
      expect(first.data.id).toBe(`${type}-1`);
      expect(second.data.id).toBe(`${type}-2`);
      expect(first.data.nodeType).toBe(type);
      expect(second.data.nodeType).toBe(type);
    });
  });

  it.each([
    ['llm', 'llm-1', { id: 'llm-1', nodeType: 'llm' }],
    ['customOutput', 'customOutput-1', { id: 'customOutput-1', nodeType: 'customOutput', outputName: 'output_1', outputType: 'Text' }],
    ['text', 'text-1', { id: 'text-1', nodeType: 'text', text: '{{input}}' }],
  ])('creates defaults for %s', (type, id, expectedData) => {
    expect(createRegisteredNode({ id, type, position: { x: 0, y: 0 } }).data).toEqual(expectedData);
  });

  it('returns null for an unknown definition or node creation request', () => {
    expect(getNodeDefinition('unknown')).toBeNull();
    expect(createRegisteredNode({ id: 'unknown-1', type: 'unknown', position: { x: 0, y: 0 } })).toBeNull();
  });

  it.each([
    [JSON.stringify({ nodeType: 'text' }), 'text'],
    ['', null],
    ['not-json', null],
    [JSON.stringify({}), null],
    [JSON.stringify({ nodeType: 42 }), null],
    [JSON.stringify({ nodeType: 'unknown' }), null],
    ['null', null],
  ])('parses drag payload %p safely', (payload, expected) => {
    expect(parseNodeType(payload)).toBe(expected);
  });
});
