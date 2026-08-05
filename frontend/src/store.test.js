import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  MarkerType,
} from 'reactflow';
import { useStore } from './store';

jest.mock('reactflow', () => ({
  addEdge: jest.fn((connection, edges) => [...edges, connection]),
  applyEdgeChanges: jest.fn((changes, edges) => [...edges, ...changes]),
  applyNodeChanges: jest.fn((changes, nodes) => [...nodes, ...changes]),
  MarkerType: { Arrow: 'arrow' },
}));

const resetStore = () => {
  useStore.setState({ nodeIDs: {}, nodes: [], edges: [] });
};

describe('pipeline store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    addEdge.mockImplementation((connection, edges) => [...edges, connection]);
    applyEdgeChanges.mockImplementation((changes, edges) => [...edges, ...changes]);
    applyNodeChanges.mockImplementation((changes, nodes) => [...nodes, ...changes]);
    resetStore();
  });

  describe('getNodeID', () => {
    it('starts at one and increments independently for each node type', () => {
      const { getNodeID } = useStore.getState();

      expect(getNodeID('text')).toBe('text-1');
      expect(getNodeID('text')).toBe('text-2');
      expect(getNodeID('llm')).toBe('llm-1');
      expect(useStore.getState().nodeIDs).toEqual({ text: 2, llm: 1 });
    });
  });

  describe('addNode', () => {
    it('appends a node without replacing existing node objects', () => {
      const existingNode = { id: 'text-1', data: { text: 'Existing' } };
      const newNode = { id: 'llm-1', data: {} };
      useStore.setState({ nodes: [existingNode] });

      useStore.getState().addNode(newNode);

      const { nodes } = useStore.getState();
      expect(nodes).toEqual([existingNode, newNode]);
      expect(nodes[0]).toBe(existingNode);
    });
  });

  describe('updateNodeField', () => {
    it('immutably updates only the matching node and its data', () => {
      const untouchedNode = { id: 'input-1', data: { inputName: 'Input' } };
      const changedNode = { id: 'text-1', data: { text: 'Before', extra: true } };
      const originalNodes = [untouchedNode, changedNode];
      useStore.setState({ nodes: originalNodes });

      useStore.getState().updateNodeField('text-1', 'text', 'After');

      const { nodes } = useStore.getState();
      expect(nodes).not.toBe(originalNodes);
      expect(nodes[0]).toBe(untouchedNode);
      expect(nodes[1]).not.toBe(changedNode);
      expect(nodes[1].data).not.toBe(changedNode.data);
      expect(nodes[1]).toEqual({
        id: 'text-1',
        data: { text: 'After', extra: true },
      });
      expect(changedNode.data.text).toBe('Before');
    });

    it('does not replace the nodes collection for an unknown node ID', () => {
      const nodes = [{ id: 'text-1', data: { text: 'Before' } }];
      useStore.setState({ nodes });

      useStore.getState().updateNodeField('missing', 'text', 'After');

      expect(useStore.getState().nodes).toBe(nodes);
    });
  });

  it('delegates node changes to React Flow with current nodes', () => {
    const nodes = [{ id: 'text-1' }];
    const changes = [{ id: 'text-1', type: 'select', selected: true }];
    useStore.setState({ nodes });

    useStore.getState().onNodesChange(changes);

    expect(applyNodeChanges).toHaveBeenCalledWith(changes, nodes);
    expect(useStore.getState().nodes).toEqual([...nodes, ...changes]);
  });

  it('delegates edge changes to React Flow with current edges', () => {
    const edges = [{ id: 'edge-1' }];
    const changes = [{ id: 'edge-1', type: 'remove' }];
    useStore.setState({ edges });

    useStore.getState().onEdgesChange(changes);

    expect(applyEdgeChanges).toHaveBeenCalledWith(changes, edges);
    expect(useStore.getState().edges).toEqual([...edges, ...changes]);
  });

  it('adds a connection with the standard edge presentation', () => {
    const edges = [{ id: 'edge-1' }];
    const connection = { source: 'input-1', target: 'text-1' };
    useStore.setState({ edges });

    useStore.getState().onConnect(connection);

    const expectedConnection = {
      ...connection,
      type: 'smoothstep',
      animated: true,
      markerEnd: { type: MarkerType.Arrow, height: '20px', width: '20px' },
    };
    expect(addEdge).toHaveBeenCalledWith(expectedConnection, edges);
    expect(useStore.getState().edges).toEqual([...edges, expectedConnection]);
  });
});
