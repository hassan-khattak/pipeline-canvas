export const JAVASCRIPT_IDENTIFIER_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export const TEXT_NODE_MIN_WIDTH = 240;
export const TEXT_NODE_MAX_WIDTH = 520;
export const TEXTAREA_MIN_HEIGHT = 76;
export const TEXTAREA_MAX_HEIGHT = 280;
export const TEXT_HANDLE_MIN_POSITION = 32;
export const TEXT_HANDLE_MAX_POSITION = 84;

const CHARACTER_WIDTH = 7;
const NODE_HORIZONTAL_CHROME = 72;
const TEXTAREA_HORIZONTAL_PADDING = 34;
const TEXTAREA_VERTICAL_PADDING = 24;
const TEXT_LINE_HEIGHT = 20;

export const clamp = (value, minimum, maximum) => (
  Math.min(Math.max(value, minimum), maximum)
);

export const extractTextVariables = (text = '') => {
  const variables = [];
  const seen = new Set();
  const expressionPattern = /{{(.*?)}}/gs;

  for (const match of String(text).matchAll(expressionPattern)) {
    const variable = match[1].trim();

    if (JAVASCRIPT_IDENTIFIER_PATTERN.test(variable) && !seen.has(variable)) {
      seen.add(variable);
      variables.push(variable);
    }
  }

  return variables;
};

export const createVariableHandleSuffix = (variable) => (
  `variable-${encodeURIComponent(variable)}`
);

const countVisualLines = (text, charactersPerLine) => (
  String(text)
    .split('\n')
    .reduce(
      (lineCount, line) => lineCount + Math.max(1, Math.ceil(line.length / charactersPerLine)),
      0
    )
);

export const calculateTextDimensions = (text = '') => {
  const normalizedText = String(text);
  const longestLineLength = Math.max(...normalizedText.split('\n').map((line) => line.length));
  const width = clamp(
    NODE_HORIZONTAL_CHROME + (longestLineLength * CHARACTER_WIDTH),
    TEXT_NODE_MIN_WIDTH,
    TEXT_NODE_MAX_WIDTH
  );
  const availableTextWidth = Math.max(CHARACTER_WIDTH, width - TEXTAREA_HORIZONTAL_PADDING);
  const charactersPerLine = Math.max(1, Math.floor(availableTextWidth / CHARACTER_WIDTH));
  const visualLineCount = countVisualLines(normalizedText, charactersPerLine);
  const naturalTextareaHeight = TEXTAREA_VERTICAL_PADDING + (visualLineCount * TEXT_LINE_HEIGHT);
  const textareaHeight = clamp(
    naturalTextareaHeight,
    TEXTAREA_MIN_HEIGHT,
    TEXTAREA_MAX_HEIGHT
  );

  return {
    width,
    textareaHeight,
    isHeightClamped: naturalTextareaHeight > TEXTAREA_MAX_HEIGHT,
  };
};

export const calculateHandlePositions = (count) => {
  const normalizedCount = Math.max(0, Math.floor(Number(count) || 0));

  if (normalizedCount === 0) {
    return [];
  }

  if (normalizedCount === 1) {
    return [(TEXT_HANDLE_MIN_POSITION + TEXT_HANDLE_MAX_POSITION) / 2];
  }

  const interval = (TEXT_HANDLE_MAX_POSITION - TEXT_HANDLE_MIN_POSITION) / (normalizedCount - 1);

  return Array.from(
    { length: normalizedCount },
    (_, index) => TEXT_HANDLE_MIN_POSITION + (interval * index)
  );
};
