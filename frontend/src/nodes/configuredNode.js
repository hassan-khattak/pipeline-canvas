import { BaseNode } from './baseNode';

export const createConfiguredNode = ({ title, description, category, fields, handles }) => {
  const ConfiguredNode = ({ id, data }) => (
    <BaseNode
      id={id}
      data={data}
      title={title}
      description={description}
      category={category}
      fields={fields}
      handles={handles}
    />
  );

  ConfiguredNode.displayName = `${title.replace(/\s+/g, '')}Node`;

  return ConfiguredNode;
};
