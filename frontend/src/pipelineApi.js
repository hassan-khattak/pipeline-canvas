const DEFAULT_API_BASE_URL = 'http://localhost:8000';
const PIPELINE_RESPONSE_KEYS = ['is_dag', 'num_edges', 'num_nodes'];

export class PipelineApiError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PipelineApiError';
  }
}

export const buildPipelineEndpoint = (baseUrl = process.env.REACT_APP_API_BASE_URL) => {
  const normalizedBaseUrl = String(baseUrl || DEFAULT_API_BASE_URL).trim().replace(/\/+$/, '');
  return `${normalizedBaseUrl || DEFAULT_API_BASE_URL}/pipelines/parse`;
};

export const createPipelinePayload = (nodes = [], edges = []) => ({
  nodes: nodes.map((node) => ({
    ...node,
    ...(node.position && { position: { ...node.position } }),
    ...(node.data && { data: { ...node.data } }),
  })),
  edges: edges.map((edge) => ({
    ...edge,
    ...(edge.markerEnd && { markerEnd: { ...edge.markerEnd } }),
  })),
});

const isValidPipelineResponse = (value) => {
  if (!value || Array.isArray(value) || typeof value !== 'object') {
    return false;
  }

  const keys = Object.keys(value).sort();
  const hasExactKeys = keys.length === PIPELINE_RESPONSE_KEYS.length
    && keys.every((key, index) => key === PIPELINE_RESPONSE_KEYS[index]);

  return hasExactKeys
    && Number.isInteger(value.num_nodes)
    && value.num_nodes >= 0
    && Number.isInteger(value.num_edges)
    && value.num_edges >= 0
    && typeof value.is_dag === 'boolean';
};

const parseJson = (body) => {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
};

const validationDetail = (detail) => {
  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => (typeof item?.msg === 'string' ? item.msg.trim() : ''))
      .filter(Boolean);

    if (messages.length > 0) {
      return messages.join('; ');
    }
  }

  return null;
};

const responseErrorMessage = (response, body) => {
  const parsedBody = parseJson(body);
  const detail = validationDetail(parsedBody?.detail);

  if (detail) {
    return detail;
  }

  if (typeof parsedBody?.message === 'string' && parsedBody.message.trim()) {
    return parsedBody.message.trim();
  }

  if (parsedBody !== null) {
    return `Pipeline service returned status ${response.status}.`;
  }

  if (body.trim()) {
    return body.trim();
  }

  return `Pipeline service returned status ${response.status}.`;
};

export const submitPipeline = async (
  nodes,
  edges,
  { fetchImpl = globalThis.fetch, baseUrl } = {}
) => {
  if (typeof fetchImpl !== 'function') {
    throw new PipelineApiError('Pipeline service is unavailable in this environment.');
  }

  const payload = createPipelinePayload(nodes, edges);
  let response;

  try {
    response = await fetchImpl(buildPipelineEndpoint(baseUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    const reason = error instanceof Error && error.message
      ? ` ${error.message}`
      : '';
    throw new PipelineApiError(`Unable to reach the pipeline service.${reason}`);
  }

  const body = await response.text();

  if (!response.ok) {
    throw new PipelineApiError(responseErrorMessage(response, body));
  }

  const parsedBody = parseJson(body);
  if (!isValidPipelineResponse(parsedBody)) {
    throw new PipelineApiError('Pipeline service returned an invalid response.');
  }

  return parsedBody;
};

export const formatPipelineSuccess = ({ num_nodes, num_edges, is_dag }) => (
  [
    'Pipeline analysis complete.',
    `Nodes: ${num_nodes}`,
    `Edges: ${num_edges}`,
    `Directed acyclic graph: ${is_dag ? 'Yes' : 'No'}`,
  ].join('\n')
);

export const formatPipelineError = (error) => {
  const message = error instanceof Error && error.message
    ? error.message
    : 'An unexpected error occurred.';

  return `Unable to analyze pipeline.\n${message}`;
};
