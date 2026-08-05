import { Handle } from 'reactflow';
import { useStore } from '../store';
import './nodes.css';

const fieldValue = (data, field) => data?.[field.name] ?? field.defaultValue ?? '';

const normalizeValue = (field, rawValue) => {
  if (field.type !== 'number') {
    return rawValue;
  }

  return rawValue === '' ? '' : Number(rawValue);
};

const NodeField = ({ nodeId, field, data, onChange }) => {
  const inputId = `${nodeId}-${field.name}`;
  const value = fieldValue(data, field);
  const commonProps = {
    id: inputId,
    name: field.name,
    value,
    onChange: (event) => onChange(field.name, normalizeValue(field, event.target.value)),
    className: 'base-node__control nodrag',
    'aria-label': field.label,
  };

  let control;

  if (field.type === 'select') {
    control = (
      <select {...commonProps}>
        {field.options.map((option) => {
          const normalizedOption = typeof option === 'string'
            ? { label: option, value: option }
            : option;

          return (
            <option key={normalizedOption.value} value={normalizedOption.value}>
              {normalizedOption.label}
            </option>
          );
        })}
      </select>
    );
  } else if (field.type === 'textarea') {
    control = <textarea {...commonProps} rows={field.rows ?? 3} />;
  } else {
    control = <input {...commonProps} type={field.type ?? 'text'} />;
  }

  return (
    <label className="base-node__field" htmlFor={inputId}>
      <span className="base-node__label">{field.label}</span>
      {control}
    </label>
  );
};

export const BaseNode = ({
  id,
  data = {},
  title,
  description,
  fields = [],
  handles = [],
  children,
  category = 'default',
}) => {
  const updateNodeField = useStore((state) => state.updateNodeField);
  const updateField = (fieldName, value) => updateNodeField(id, fieldName, value);

  return (
    <section className={`base-node base-node--${category}`} data-testid={`node-${id}`}>
      {handles.map((handle) => (
        <Handle
          key={handle.id}
          id={`${id}-${handle.id}`}
          type={handle.type}
          position={handle.position}
          style={handle.style}
        />
      ))}

      <header className="base-node__header">
        <strong className="base-node__title">{title}</strong>
        {description && <span className="base-node__description">{description}</span>}
      </header>

      {(fields.length > 0 || children) && (
        <div className="base-node__body">
          {fields.map((field) => (
            <NodeField
              key={field.name}
              nodeId={id}
              field={field}
              data={data}
              onChange={updateField}
            />
          ))}
          {children && <div className="base-node__content">{children}</div>}
        </div>
      )}
    </section>
  );
};
