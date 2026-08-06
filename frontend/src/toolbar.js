// toolbar.js

import { DraggableNode } from './draggableNode';
import { toolbarNodes } from './nodes/nodeRegistry';

export const PipelineToolbar = () => {

    return (
        <aside className="node-catalog" aria-labelledby="node-catalog-title">
            <div className="node-catalog__header">
              <div>
                <p className="node-catalog__eyebrow">Node library</p>
                <h2 className="node-catalog__title" id="node-catalog-title">Build your pipeline</h2>
              </div>
              <p className="node-catalog__instructions" id="node-catalog-instructions">
                Drag a node onto the canvas to add it.
              </p>
            </div>
            <div className="node-catalog__list" role="list" aria-label="Available pipeline nodes">
                {toolbarNodes.map((node) => (
                  <DraggableNode
                    key={node.type}
                    type={node.type}
                    label={node.label}
                    category={node.category}
                  />
                ))}
            </div>
        </aside>
    );
};
