import {
  PipelineApiError,
  buildPipelineEndpoint,
  createPipelinePayload,
  formatPipelineError,
  formatPipelineSuccess,
  submitPipeline,
} from './pipelineApi';

const response = ({ ok = true, status = 200, body = '' } = {}) => ({
  ok,
  status,
  text: jest.fn().mockResolvedValue(body),
});

const validResult = { num_nodes: 2, num_edges: 1, is_dag: true };

describe('pipeline API configuration and payloads', () => {
  it('builds the default endpoint when configuration is absent or blank', () => {
    const originalBaseUrl = process.env.REACT_APP_API_BASE_URL;
    delete process.env.REACT_APP_API_BASE_URL;

    try {
      expect(buildPipelineEndpoint()).toBe('http://localhost:8000/pipelines/parse');
      expect(buildPipelineEndpoint('')).toBe('http://localhost:8000/pipelines/parse');
      expect(buildPipelineEndpoint('   ')).toBe('http://localhost:8000/pipelines/parse');
    } finally {
      if (originalBaseUrl === undefined) {
        delete process.env.REACT_APP_API_BASE_URL;
      } else {
        process.env.REACT_APP_API_BASE_URL = originalBaseUrl;
      }
    }
  });

  it('normalizes configured base URLs with or without trailing slashes', () => {
    expect(buildPipelineEndpoint('https://api.example.com'))
      .toBe('https://api.example.com/pipelines/parse');
    expect(buildPipelineEndpoint(' https://api.example.com/base/// '))
      .toBe('https://api.example.com/base/pipelines/parse');
  });

  it('copies React Flow payload data without mutating its inputs', () => {
    const nodes = [{
      id: 'text-1',
      type: 'text',
      position: { x: 10, y: 20 },
      data: { text: '{{input}}' },
    }];
    const edges = [{
      id: 'edge-1',
      source: 'input-1',
      target: 'text-1',
      sourceHandle: 'input-1-value',
      targetHandle: 'text-1-variable-input',
      markerEnd: { type: 'arrow' },
    }];

    const payload = createPipelinePayload(nodes, edges);

    expect(payload).toEqual({ nodes, edges });
    expect(payload.nodes).not.toBe(nodes);
    expect(payload.nodes[0]).not.toBe(nodes[0]);
    expect(payload.nodes[0].position).not.toBe(nodes[0].position);
    expect(payload.nodes[0].data).not.toBe(nodes[0].data);
    expect(payload.edges).not.toBe(edges);
    expect(payload.edges[0]).not.toBe(edges[0]);
    expect(payload.edges[0].markerEnd).not.toBe(edges[0].markerEnd);

    payload.nodes[0].data.text = 'changed';
    payload.edges[0].markerEnd.type = 'changed';
    expect(nodes[0].data.text).toBe('{{input}}');
    expect(edges[0].markerEnd.type).toBe('arrow');
  });

  it('uses empty arrays when payload inputs are omitted', () => {
    expect(createPipelinePayload()).toEqual({ nodes: [], edges: [] });
  });
});

describe('pipeline submission transport', () => {
  it('posts the exact JSON payload and returns a valid result', async () => {
    const fetchImpl = jest.fn().mockResolvedValue(response({
      body: JSON.stringify(validResult),
    }));
    const nodes = [{ id: 'a', position: { x: 1, y: 2 }, data: { value: 'saved' } }];
    const edges = [{ id: 'edge-1', source: 'a', target: 'b' }];

    await expect(submitPipeline(nodes, edges, {
      fetchImpl,
      baseUrl: 'http://service.test/',
    })).resolves.toEqual(validResult);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(
      'http://service.test/pipelines/parse',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodes, edges }),
      }
    );
  });

  it('accepts a valid empty-pipeline response', async () => {
    const emptyResult = { num_nodes: 0, num_edges: 0, is_dag: true };
    const fetchImpl = jest.fn().mockResolvedValue(response({
      body: JSON.stringify(emptyResult),
    }));

    await expect(submitPipeline([], [], { fetchImpl })).resolves.toEqual(emptyResult);
  });

  it('uses the global fetch implementation and default options when not injected', async () => {
    const hadGlobalFetch = Object.prototype.hasOwnProperty.call(globalThis, 'fetch');
    const originalFetch = globalThis.fetch;
    globalThis.fetch = jest.fn().mockResolvedValue(response({
      body: JSON.stringify(validResult),
    }));

    try {
      await expect(submitPipeline([], [])).resolves.toEqual(validResult);
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'http://localhost:8000/pipelines/parse',
        expect.objectContaining({ method: 'POST' })
      );
    } finally {
      if (hadGlobalFetch) {
        globalThis.fetch = originalFetch;
      } else {
        delete globalThis.fetch;
      }
    }
  });

  it.each([
    ['null', null],
    ['array', []],
    ['missing key', { num_nodes: 1, num_edges: 0 }],
    ['extra key', { ...validResult, extra: true }],
    ['boolean node count', { ...validResult, num_nodes: true }],
    ['string node count', { ...validResult, num_nodes: '2' }],
    ['negative node count', { ...validResult, num_nodes: -1 }],
    ['fractional node count', { ...validResult, num_nodes: 1.5 }],
    ['boolean edge count', { ...validResult, num_edges: false }],
    ['string edge count', { ...validResult, num_edges: '1' }],
    ['negative edge count', { ...validResult, num_edges: -1 }],
    ['fractional edge count', { ...validResult, num_edges: 0.5 }],
    ['non-boolean DAG', { ...validResult, is_dag: 'yes' }],
  ])('rejects an invalid success response: %s', async (_case, body) => {
    const fetchImpl = jest.fn().mockResolvedValue(response({
      body: JSON.stringify(body),
    }));

    await expect(submitPipeline([], [], { fetchImpl }))
      .rejects.toThrow('Pipeline service returned an invalid response.');
  });

  it('rejects malformed and empty successful bodies', async () => {
    const malformedFetch = jest.fn().mockResolvedValue(response({ body: '{invalid' }));
    const emptyFetch = jest.fn().mockResolvedValue(response());

    await expect(submitPipeline([], [], { fetchImpl: malformedFetch }))
      .rejects.toThrow('Pipeline service returned an invalid response.');
    await expect(submitPipeline([], [], { fetchImpl: emptyFetch }))
      .rejects.toThrow('Pipeline service returned an invalid response.');
  });

  it.each([
    [
      'string detail',
      JSON.stringify({ detail: 'Node IDs must be unique' }),
      'Node IDs must be unique',
    ],
    [
      'validation details',
      JSON.stringify({
        detail: [
          { msg: 'Field required' },
          { location: ['body'] },
          { msg: 'Input should be a list' },
        ],
      }),
      'Field required; Input should be a list',
    ],
    [
      'message property',
      JSON.stringify({ message: 'Service unavailable' }),
      'Service unavailable',
    ],
    ['plain text', 'Gateway timeout', 'Gateway timeout'],
    ['malformed JSON', '{bad-json', '{bad-json'],
    ['', '', 'Pipeline service returned status 503.'],
  ])('normalizes a non-success response with %s', async (_case, body, expected) => {
    const fetchImpl = jest.fn().mockResolvedValue(response({
      ok: false,
      status: 503,
      body,
    }));

    await expect(submitPipeline([], [], { fetchImpl }))
      .rejects.toEqual(new PipelineApiError(expected));
  });

  it('uses the status fallback for JSON without a useful error message', async () => {
    const fetchImpl = jest.fn().mockResolvedValue(response({
      ok: false,
      status: 422,
      body: JSON.stringify({ detail: [], metadata: true }),
    }));

    await expect(submitPipeline([], [], { fetchImpl }))
      .rejects.toThrow('Pipeline service returned status 422.');
  });

  it('normalizes network errors without exposing non-error values', async () => {
    const rejectedWithError = jest.fn().mockRejectedValue(new Error('Connection refused'));
    const rejectedWithoutError = jest.fn().mockRejectedValue('offline');

    await expect(submitPipeline([], [], { fetchImpl: rejectedWithError }))
      .rejects.toThrow('Unable to reach the pipeline service. Connection refused');
    await expect(submitPipeline([], [], { fetchImpl: rejectedWithoutError }))
      .rejects.toThrow('Unable to reach the pipeline service.');
  });

  it('rejects an environment without a fetch implementation', async () => {
    await expect(submitPipeline([], [], { fetchImpl: null }))
      .rejects.toThrow('Pipeline service is unavailable in this environment.');
  });
});

describe('pipeline alert formatting', () => {
  it('formats every successful response value for users', () => {
    expect(formatPipelineSuccess(validResult)).toBe([
      'Pipeline analysis complete.',
      'Nodes: 2',
      'Edges: 1',
      'Directed acyclic graph: Yes',
    ].join('\n'));

    expect(formatPipelineSuccess({ ...validResult, is_dag: false }))
      .toContain('Directed acyclic graph: No');
  });

  it('formats known and unexpected errors safely', () => {
    expect(formatPipelineError(new Error('Connection failed')))
      .toBe('Unable to analyze pipeline.\nConnection failed');
    expect(formatPipelineError('unexpected'))
      .toBe('Unable to analyze pipeline.\nAn unexpected error occurred.');
  });
});
