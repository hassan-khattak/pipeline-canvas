import { Position } from 'reactflow';
import { createConfiguredNode } from './configuredNode';

const apiConfig = {
  type: 'api',
  title: 'API',
  description: 'Send a request to an HTTP endpoint.',
  category: 'integration',
  fields: [
    { name: 'method', label: 'Method', type: 'select', defaultValue: 'GET', options: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] },
    { name: 'endpoint', label: 'Endpoint', defaultValue: 'https://api.example.com' },
  ],
  handles: [
    { id: 'request', label: 'Request', type: 'target', position: Position.Left },
    { id: 'response', label: 'Response', type: 'source', position: Position.Right },
  ],
};

const filterConfig = {
  type: 'filter',
  title: 'Filter',
  description: 'Route data according to a condition.',
  category: 'processor',
  fields: [
    { name: 'operator', label: 'Operator', type: 'select', defaultValue: 'equals', options: [
      { label: 'Equals', value: 'equals' },
      { label: 'Contains', value: 'contains' },
      { label: 'Greater than', value: 'greaterThan' },
      { label: 'Less than', value: 'lessThan' },
    ] },
    { name: 'value', label: 'Compare value', defaultValue: '' },
  ],
  handles: [
    { id: 'data', label: 'Data', type: 'target', position: Position.Left, style: { top: '35%' } },
    { id: 'condition', label: 'Condition', type: 'target', position: Position.Left, style: { top: '70%' } },
    { id: 'matched', label: 'Match', type: 'source', position: Position.Right, style: { top: '35%' } },
    { id: 'unmatched', label: 'No match', type: 'source', position: Position.Right, style: { top: '70%' } },
  ],
};

const mergeConfig = {
  type: 'merge',
  title: 'Merge',
  description: 'Combine two pipeline values.',
  category: 'processor',
  fields: [
    { name: 'strategy', label: 'Strategy', type: 'select', defaultValue: 'append', options: [
      { label: 'Append', value: 'append' },
      { label: 'Object merge', value: 'object' },
      { label: 'First available', value: 'first' },
    ] },
  ],
  handles: [
    { id: 'first', label: 'First', type: 'target', position: Position.Left, style: { top: `${100 / 3}%` } },
    { id: 'second', label: 'Second', type: 'target', position: Position.Left, style: { top: `${200 / 3}%` } },
    { id: 'merged', label: 'Merged', type: 'source', position: Position.Right },
  ],
};

const noteConfig = {
  type: 'note',
  title: 'Note',
  description: 'Document a pipeline decision.',
  category: 'utility',
  fields: [
    { name: 'note', label: 'Note', type: 'textarea', defaultValue: '', rows: 4 },
  ],
  handles: [],
};

const databaseConfig = {
  type: 'database',
  title: 'Database',
  description: 'Run an operation against a data store.',
  category: 'integration',
  fields: [
    { name: 'database', label: 'Database', type: 'select', defaultValue: 'PostgreSQL', options: ['PostgreSQL', 'MySQL', 'MongoDB'] },
    { name: 'operation', label: 'Operation', type: 'select', defaultValue: 'Query', options: ['Query', 'Insert', 'Update', 'Delete'] },
  ],
  handles: [
    { id: 'query', label: 'Query', type: 'target', position: Position.Left },
    { id: 'result', label: 'Result', type: 'source', position: Position.Right },
  ],
};

const configs = [apiConfig, filterConfig, mergeConfig, noteConfig, databaseConfig];

const initialDataFromFields = (config, id) => ({
  id,
  nodeType: config.type,
  ...Object.fromEntries(config.fields.map((field) => [field.name, field.defaultValue ?? ''])),
});

export const demonstrationNodeDefinitions = configs.map((config) => ({
  ...config,
  component: createConfiguredNode(config),
  initialData: (id) => initialDataFromFields(config, id),
}));
