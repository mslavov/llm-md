/**
 * Shared utilities for converters
 * Extracts common formatting logic to reduce code duplication
 */

import * as yaml from 'js-yaml';

/**
 * Convert data to YAML format in a code block
 * Used by both YAMLConverter and HybridConverter for deep nesting
 * @param data Data to convert to YAML
 * @returns YAML code block string
 */
export function convertToYAML(data: unknown): string {
  try {
    const yamlString = yaml.dump(data, {
      indent: 2,
      lineWidth: -1, // No line width limit
      noRefs: true,  // Don't use anchors/references
      sortKeys: false, // Preserve key order
    });

    return '```yaml\n' + yamlString + '```';
  } catch (error) {
    // Fallback to JSON if YAML conversion fails
    return '```yaml\n' + JSON.stringify(data, null, 2) + '\n```';
  }
}

/**
 * Convert simple key-value pairs to plain code block
 * Used by HybridConverter for simple properties
 * Format: ```\nkey1: value1\nkey2: value2\n```
 * @param obj Object with simple properties
 * @returns Plain text code block
 */
export function formatCodeBlock(obj: Record<string, unknown>): string {
  const lines: string[] = [];

  Object.entries(obj).forEach(([key, value]) => {
    // Format value without JSON.stringify for primitives
    let formattedValue: string;
    if (value === null) {
      formattedValue = 'null';
    } else if (value === undefined) {
      formattedValue = 'undefined';
    } else if (typeof value === 'string') {
      formattedValue = value;
    } else if (typeof value === 'boolean' || typeof value === 'number') {
      formattedValue = String(value);
    } else if (Array.isArray(value)) {
      // Arrays shown as JSON
      formattedValue = JSON.stringify(value);
    } else {
      // Objects shown as JSON
      formattedValue = JSON.stringify(value);
    }

    lines.push(`${key}: ${formattedValue}`);
  });

  return '```\n' + lines.join('\n') + '\n```';
}
