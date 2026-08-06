import { getNodeDefinition } from './nodes/nodeRegistry';

export const canvasBackground = {
  color: '#c9cce2',
  gap: 20,
  size: 1.25,
};

export const connectionLineStyle = {
  stroke: '#635bff',
  strokeWidth: 2,
};

export const miniMapConfig = {
  maskColor: 'rgb(244 245 251 / 72%)',
  categoryColors: {
    input: '#0f8f79',
    output: '#d14d72',
    processor: '#7257d9',
    integration: '#2577c9',
    text: '#b7791f',
    utility: '#64748b',
    default: '#8a94a6',
  },
};

export const getMiniMapNodeColor = (node) => {
  const category = getNodeDefinition(node?.type)?.category ?? 'default';
  return miniMapConfig.categoryColors[category] ?? miniMapConfig.categoryColors.default;
};
