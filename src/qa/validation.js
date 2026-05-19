export function validateAgainstSchema(schema, value, label = "value") {
  const errors = [];
  validateNode(schema, value, label, errors, schema);
  return {
    valid: errors.length === 0,
    errors
  };
}

export function assertValid(schema, value, label) {
  const result = validateAgainstSchema(schema, value, label);
  if (!result.valid) {
    const error = new Error(`${label} failed schema validation`);
    error.details = result.errors;
    throw error;
  }
}

function validateNode(schema, value, path, errors, rootSchema) {
  if (!schema || typeof schema !== "object") return;
  if (schema.$ref) {
    return validateNode(resolveRef(rootSchema, schema.$ref), value, path, errors, rootSchema);
  }

  if (schema.type && !matchesType(schema.type, value)) {
    errors.push(`${path} expected ${schema.type}`);
    return;
  }

  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${path} must be one of: ${schema.enum.join(", ")}`);
  }

  if (typeof schema.minimum === "number" && value < schema.minimum) {
    errors.push(`${path} must be >= ${schema.minimum}`);
  }

  if (typeof schema.maximum === "number" && value > schema.maximum) {
    errors.push(`${path} must be <= ${schema.maximum}`);
  }

  if (schema.minLength && typeof value === "string" && value.length < schema.minLength) {
    errors.push(`${path} must not be empty`);
  }

  if (schema.type === "object") validateObject(schema, value, path, errors, rootSchema);
  if (schema.type === "array") validateArray(schema, value, path, errors, rootSchema);
}

function validateObject(schema, value, path, errors, rootSchema) {
  const required = schema.required || [];
  for (const key of required) {
    if (!(key in value)) errors.push(`${path}.${key} is required`);
  }

  const properties = schema.properties || {};
  if (schema.additionalProperties === false) {
    for (const key of Object.keys(value)) {
      if (!(key in properties)) errors.push(`${path}.${key} is not allowed`);
    }
  }

  for (const [key, childSchema] of Object.entries(properties)) {
    if (key in value) validateNode(childSchema, value[key], `${path}.${key}`, errors, rootSchema);
  }
}

function validateArray(schema, value, path, errors, rootSchema) {
  if (!schema.items) return;
  value.forEach((item, index) => {
    validateNode(schema.items, item, `${path}[${index}]`, errors, rootSchema);
  });
}

function resolveRef(rootSchema, ref) {
  if (!ref.startsWith("#/")) throw new Error(`Unsupported schema ref: ${ref}`);
  return ref
    .slice(2)
    .split("/")
    .reduce((node, key) => node?.[key], rootSchema);
}

function matchesType(type, value) {
  if (type === "array") return Array.isArray(value);
  if (type === "object") return value !== null && typeof value === "object" && !Array.isArray(value);
  if (type === "integer") return Number.isInteger(value);
  return typeof value === type;
}
