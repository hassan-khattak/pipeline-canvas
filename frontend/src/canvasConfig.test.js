import {
  canvasBackground,
  connectionLineStyle,
  getMiniMapNodeColor,
  miniMapConfig,
} from './canvasConfig';

describe('canvas presentation configuration', () => {
  it('provides a consistent grid and connection line', () => {
    expect(canvasBackground).toEqual({ color: '#c9cce2', gap: 20, size: 1.25 });
    expect(connectionLineStyle).toEqual({ stroke: '#635bff', strokeWidth: 2 });
  });

  it.each([
    ['customInput', 'input'],
    ['customOutput', 'output'],
    ['llm', 'processor'],
    ['api', 'integration'],
    ['text', 'text'],
    ['note', 'utility'],
  ])('maps %s nodes to their %s category color', (type, category) => {
    expect(getMiniMapNodeColor({ type })).toBe(miniMapConfig.categoryColors[category]);
  });

  it('uses the default MiniMap color for missing and unknown node types', () => {
    expect(getMiniMapNodeColor()).toBe(miniMapConfig.categoryColors.default);
    expect(getMiniMapNodeColor({ type: 'unknown' })).toBe(miniMapConfig.categoryColors.default);
  });
});
