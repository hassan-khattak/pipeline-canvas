import {
  JAVASCRIPT_IDENTIFIER_PATTERN,
  TEXTAREA_MAX_HEIGHT,
  TEXTAREA_MIN_HEIGHT,
  TEXT_HANDLE_MAX_POSITION,
  TEXT_HANDLE_MIN_POSITION,
  TEXT_NODE_MAX_WIDTH,
  TEXT_NODE_MIN_WIDTH,
  calculateHandlePositions,
  calculateTextDimensions,
  clamp,
  createVariableHandleSuffix,
  extractTextVariables,
} from './textNodeUtils';

describe('Text node utilities', () => {
  describe('variable extraction', () => {
    it('extracts supported identifiers with brace padding and multiline input', () => {
      const text = 'Hello {{ input }}\n{{_value}} + {{$value}} + {{value2}}';

      expect(extractTextVariables(text)).toEqual(['input', '_value', '$value', 'value2']);
    });

    it('deduplicates exact names in first-appearance order and remains case-sensitive', () => {
      expect(extractTextVariables('{{second}} {{first}} {{second}} {{Second}} {{first}}'))
        .toEqual(['second', 'first', 'Second']);
    });

    it.each([
      ['', []],
      ['{{}} {{   }}', []],
      ['{{incomplete', []],
      ['incomplete}}', []],
      ['{{1value}} {{has space}} {{user.name}}', []],
      ['{{a + b}} {{call()}} {{items[0]}} {{key: value}}', []],
      ['{{ {{nested}} }} {{{triple}}}', []],
      ['{{valid}} and {{invalid-name}}', ['valid']],
    ])('handles invalid expression case %#', (text, expected) => {
      expect(extractTextVariables(text)).toEqual(expected);
    });

    it('uses empty text when no extraction input is provided', () => {
      expect(extractTextVariables()).toEqual([]);
    });

    it('coerces non-string input without retaining state or mutating its source', () => {
      const source = new String('{{boxed}}'); // eslint-disable-line no-new-wrappers

      expect(extractTextVariables(source)).toEqual(['boxed']);
      expect(extractTextVariables('{{next}}')).toEqual(['next']);
      expect(source.toString()).toBe('{{boxed}}');
    });

    it('publishes the exact identifier rule used by extraction', () => {
      expect(JAVASCRIPT_IDENTIFIER_PATTERN.test('$valid_2')).toBe(true);
      expect(JAVASCRIPT_IDENTIFIER_PATTERN.test('2invalid')).toBe(false);
    });
  });

  describe('Handle identity and placement', () => {
    it('creates stable, distinct, encoded suffixes without index-based identity', () => {
      expect(createVariableHandleSuffix('input')).toBe('variable-input');
      expect(createVariableHandleSuffix('$value')).toBe('variable-%24value');
      expect(createVariableHandleSuffix('_value')).toBe('variable-_value');
      expect(createVariableHandleSuffix('input')).toBe(createVariableHandleSuffix('input'));
    });

    it('returns safe positions for absent, singular, invalid, and fractional counts', () => {
      expect(calculateHandlePositions(0)).toEqual([]);
      expect(calculateHandlePositions(-3)).toEqual([]);
      expect(calculateHandlePositions('invalid')).toEqual([]);
      expect(calculateHandlePositions(1)).toEqual([
        (TEXT_HANDLE_MIN_POSITION + TEXT_HANDLE_MAX_POSITION) / 2,
      ]);
      expect(calculateHandlePositions(2.9)).toHaveLength(2);
    });

    it('distributes multiple positions in order within the documented bounds', () => {
      const positions = calculateHandlePositions(5);

      expect(positions).toHaveLength(5);
      expect(positions[0]).toBe(TEXT_HANDLE_MIN_POSITION);
      expect(positions.at(-1)).toBe(TEXT_HANDLE_MAX_POSITION);
      expect(positions.every((position, index) => (
        position >= TEXT_HANDLE_MIN_POSITION
        && position <= TEXT_HANDLE_MAX_POSITION
        && (index === 0 || position > positions[index - 1])
      ))).toBe(true);
    });
  });

  describe('bounded text sizing', () => {
    it('clamps values at both limits and preserves values inside the range', () => {
      expect(clamp(-1, 0, 10)).toBe(0);
      expect(clamp(4, 0, 10)).toBe(4);
      expect(clamp(11, 0, 10)).toBe(10);
    });

    it('uses minimum dimensions for empty and short content', () => {
      expect(calculateTextDimensions()).toEqual({
        width: TEXT_NODE_MIN_WIDTH,
        textareaHeight: TEXTAREA_MIN_HEIGHT,
        isHeightClamped: false,
      });
      expect(calculateTextDimensions('')).toEqual({
        width: TEXT_NODE_MIN_WIDTH,
        textareaHeight: TEXTAREA_MIN_HEIGHT,
        isHeightClamped: false,
      });
      expect(calculateTextDimensions('Short text')).toEqual(
        expect.objectContaining({ width: TEXT_NODE_MIN_WIDTH, textareaHeight: TEXTAREA_MIN_HEIGHT })
      );
    });

    it('increases width for a long visual line and height for explicit lines', () => {
      const wide = calculateTextDimensions('x'.repeat(40));
      const multiline = calculateTextDimensions(Array.from({ length: 6 }, (_, index) => `line ${index}`).join('\n'));

      expect(wide.width).toBeGreaterThan(TEXT_NODE_MIN_WIDTH);
      expect(wide.width).toBeLessThan(TEXT_NODE_MAX_WIDTH);
      expect(multiline.textareaHeight).toBeGreaterThan(TEXTAREA_MIN_HEIGHT);
      expect(multiline.textareaHeight).toBeLessThan(TEXTAREA_MAX_HEIGHT);
    });

    it('accounts for wrapping and clamps extreme content to both maxima', () => {
      const longLine = calculateTextDimensions('x'.repeat(2000));
      const manyLines = calculateTextDimensions(Array(100).fill('content').join('\n'));

      expect(longLine).toEqual({
        width: TEXT_NODE_MAX_WIDTH,
        textareaHeight: TEXTAREA_MAX_HEIGHT,
        isHeightClamped: true,
      });
      expect(manyLines.width).toBe(TEXT_NODE_MIN_WIDTH);
      expect(manyLines.textareaHeight).toBe(TEXTAREA_MAX_HEIGHT);
      expect(manyLines.isHeightClamped).toBe(true);
    });

    it('coerces input and returns fresh deterministic results', () => {
      const first = calculateTextDimensions(12345);
      const second = calculateTextDimensions(12345);

      expect(first).toEqual(second);
      expect(first).not.toBe(second);
    });
  });
});
