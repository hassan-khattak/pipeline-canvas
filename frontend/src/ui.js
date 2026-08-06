import { useState, useRef, useCallback } from 'react';
import ReactFlow, { Controls, Background, MiniMap } from 'reactflow';
import { useStore } from './store';
import { createRegisteredNode, nodeTypes, parseNodeType } from './nodes/nodeRegistry';
import {
  canvasBackground,
  connectionLineStyle,
  getMiniMapNodeColor,
  miniMapConfig,
} from './canvasConfig';

import 'reactflow/dist/style.css';

const gridSize = canvasBackground.gap;
const proOptions = { hideAttribution: true };
export const PipelineUI = () => {
    const reactFlowWrapper = useRef(null);
    const [reactFlowInstance, setReactFlowInstance] = useState(null);
    const nodes = useStore((state) => state.nodes);
    const edges = useStore((state) => state.edges);
    const getNodeID = useStore((state) => state.getNodeID);
    const addNode = useStore((state) => state.addNode);
    const onNodesChange = useStore((state) => state.onNodesChange);
    const onEdgesChange = useStore((state) => state.onEdgesChange);
    const onConnect = useStore((state) => state.onConnect);

    const onDrop = useCallback(
        (event) => {
          event.preventDefault();

          const serializedPayload = event.dataTransfer?.getData('application/reactflow');
          const type = parseNodeType(serializedPayload);

          if (!type || !reactFlowInstance || !reactFlowWrapper.current) {
            return;
          }

          const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
          const position = reactFlowInstance.project({
            x: event.clientX - reactFlowBounds.left,
            y: event.clientY - reactFlowBounds.top,
          });
          const nodeID = getNodeID(type);
          const newNode = createRegisteredNode({ id: nodeID, type, position });

          if (newNode) {
            addNode(newNode);
          }
        },
        [addNode, getNodeID, reactFlowInstance]
    );

    const onDragOver = useCallback((event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, []);

    return (
        <>
        <div
            ref={reactFlowWrapper}
            className="pipeline-canvas"
            role="region"
            aria-label="Pipeline canvas"
        >
            <ReactFlow
                className="pipeline-flow"
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onInit={setReactFlowInstance}
                nodeTypes={nodeTypes}
                proOptions={proOptions}
                snapGrid={[gridSize, gridSize]}
                connectionLineType='smoothstep'
                connectionLineStyle={connectionLineStyle}
            >
                <Background
                    color={canvasBackground.color}
                    gap={canvasBackground.gap}
                    size={canvasBackground.size}
                />
                <Controls showInteractive={false} />
                <MiniMap
                    nodeColor={getMiniMapNodeColor}
                    maskColor={miniMapConfig.maskColor}
                    pannable
                    zoomable
                />
                {nodes.length === 0 && (
                  <div className="pipeline-empty-state" aria-live="polite">
                    <span className="pipeline-empty-state__mark" aria-hidden="true">+</span>
                    <strong>Start building your pipeline</strong>
                    <span>Drag a node from the library and drop it anywhere on the canvas.</span>
                  </div>
                )}
            </ReactFlow>
        </div>
        </>
    )
}
