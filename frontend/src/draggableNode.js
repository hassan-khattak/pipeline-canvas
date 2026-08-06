import { useState } from 'react';

const categoryMarks = {
  input: 'IN',
  output: 'OUT',
  processor: 'FX',
  integration: 'API',
  text: 'TXT',
  utility: 'NOTE',
};

export const DraggableNode = ({ type, label, category }) => {
    const [isDragging, setIsDragging] = useState(false);

    const onDragStart = (event, nodeType) => {
      const appData = { nodeType };
      setIsDragging(true);
      event.dataTransfer.setData('application/reactflow', JSON.stringify(appData));
      event.dataTransfer.effectAllowed = 'move';
    };

    const onDragEnd = () => setIsDragging(false);

    const classNames = [
      'node-catalog-card',
      `node-catalog-card--${category}`,
      isDragging ? 'node-catalog-card--dragging' : '',
    ].filter(Boolean).join(' ');
  
    return (
      <div
        className={classNames}
        data-category={category}
        data-node-type={type}
        onDragStart={(event) => onDragStart(event, type)}
        onDragEnd={onDragEnd}
        role="listitem"
        tabIndex="0"
        aria-label={`${label} node. Drag to the pipeline canvas.`}
        aria-describedby="node-catalog-instructions"
        draggable
      >
          <span className="node-catalog-card__mark" aria-hidden="true">
            {categoryMarks[category] ?? 'NODE'}
          </span>
          <span className="node-catalog-card__content">
            <strong className="node-catalog-card__label">{label}</strong>
            <span className="node-catalog-card__category">{category}</span>
          </span>
          <span className="node-catalog-card__grip" aria-hidden="true">⠿</span>
      </div>
    );
  };
  
