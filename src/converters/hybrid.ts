/**
 * Hybrid Converter - intelligent converter for medium-depth objects
 * Uses hierarchical headers for structure, code blocks for simple properties,
 * and YAML blocks for deeply nested sub-objects
 */

import { Converter, ConversionOptions } from '../types';
import { formatValue } from '../utils';
import { convertToYAML, formatCodeBlock } from './shared';

export class HybridConverter implements Converter {
  private visited: WeakSet<object>;

  constructor() {
    this.visited = new WeakSet();
  }

  /**
   * Convert data to hierarchical headers format
   * Supports hybrid mode: uses YAML blocks for deeply nested sub-objects
   * @param data Data to convert
   * @param options Conversion options
   * @returns Markdown with hierarchical headers
   */
  convert(data: unknown, options?: ConversionOptions): string {
    // Reset visited set for each conversion
    this.visited = new WeakSet();
    return this.convertValue(data, 2, 1, options);
  }

  /**
   * Recursively convert values with headers
   * @param data Data to convert
   * @param level Current header level (2-6)
   * @param depth Current depth in object hierarchy
   * @param options Conversion options
   * @returns Markdown string
   */
  private convertValue(data: unknown, level: number, depth: number, options?: ConversionOptions): string {
    if (data === null || data === undefined || typeof data !== 'object') {
      return String(data);
    }

    if (Array.isArray(data)) {
      return this.convertArray(data);
    }

    return this.convertObject(data as Record<string, unknown>, level, depth, options);
  }

  /**
   * Convert an object with headers and code blocks (Markdown-KV format)
   * @param obj Object to convert
   * @param level Current header level
   * @param depth Current depth in object hierarchy
   * @param options Conversion options
   * @returns Markdown string
   */
  private convertObject(obj: Record<string, unknown>, level: number, depth: number, options?: ConversionOptions): string {
    const sections: string[] = [];
    const headerLevel = '#'.repeat(Math.min(level, 6)); // Max h6
    const maxHeaderDepth = options?.maxHeaderDepth ?? 5; // Default: transition to YAML at depth 5
    const simpleProps: Record<string, unknown> = {};
    const nestedObjects: Array<[string, unknown]> = [];

    // Separate simple properties from nested objects
    Object.entries(obj).forEach(([key, value]) => {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        // Nested object - will create sub-section
        nestedObjects.push([key, value]);
      } else if (
        Array.isArray(value) &&
        value.length > 0 &&
        value.every((item) => typeof item === 'object' && !Array.isArray(item))
      ) {
        // Array of objects - will create sub-section with special formatting
        nestedObjects.push([key, value]);
      } else {
        // Simple property (primitive or simple array) - will go in code block
        simpleProps[key] = value;
      }
    });

    // If there are simple properties, output them in a code block first
    if (Object.keys(simpleProps).length > 0) {
      sections.push(formatCodeBlock(simpleProps));
      sections.push('');
    }

    // For each nested object or special array, create a header section
    nestedObjects.forEach(([key, value]) => {
      sections.push(`${headerLevel} ${key}\n`);

      if (
        Array.isArray(value) &&
        value.length > 0 &&
        value.every((item) => typeof item === 'object' && !Array.isArray(item))
      ) {
        // Array of objects - convert to list with key-value pairs
        const list = value
          .map((item) => {
            if (item === null) return '- `null`';
            const kvPairs = Object.entries(item as Record<string, unknown>)
              .map(([k, v]) => `  - **${k}**: ${formatValue(v)}`)
              .join('\n');
            return kvPairs;
          })
          .join('\n\n');
        sections.push(list);
      } else {
        // Nested object - pass current depth + 1
        const nestedObj = value as Record<string, unknown>;
        const nestedContent = this.convertNestedObject(nestedObj, depth + 1, maxHeaderDepth, level + 1);
        sections.push(nestedContent);
      }

      sections.push(''); // Add blank line between sections
    });

    return sections.join('\n').trim();
  }

  /**
   * Convert nested object - uses headers, key-value pairs, or YAML blocks
   * based on current depth in hierarchy
   * @param obj Object to convert
   * @param currentDepth Current depth in object hierarchy
   * @param maxHeaderDepth Maximum depth before switching to YAML
   * @param level Current header level (for recursive headers)
   * @returns Markdown string
   */
  private convertNestedObject(
    obj: Record<string, unknown>,
    currentDepth: number,
    maxHeaderDepth: number,
    level: number
  ): string {
    // Check for circular references
    if (this.visited.has(obj)) {
      return '`[Circular Reference]`';
    }
    this.visited.add(obj);

    // FIXED: Compare current depth in hierarchy, not total depth of object
    if (currentDepth > maxHeaderDepth) {
      return convertToYAML(obj);
    }

    // If we're within header depth limits and not at max h6 level
    // Use recursive headers for nested objects
    if (level <= 6) {
      return this.convertObjectWithHeaders(obj, level, currentDepth, maxHeaderDepth);
    }

    // Fallback: use key-value pairs for flat display
    return this.convertToKeyValue(obj, currentDepth, maxHeaderDepth);
  }

  /**
   * Convert object with headers + code blocks (Markdown-KV format)
   * Separates simple properties (shown in code blocks) from nested objects (shown as sub-headers)
   * @param obj Object to convert
   * @param level Current header level
   * @param currentDepth Current depth in hierarchy
   * @param maxHeaderDepth Maximum depth before switching to YAML
   * @returns Markdown with headers and code blocks
   */
  private convertObjectWithHeaders(
    obj: Record<string, unknown>,
    level: number,
    currentDepth: number,
    maxHeaderDepth: number
  ): string {
    const sections: string[] = [];
    const simpleProps: Record<string, unknown> = {};
    const nestedObjects: Array<[string, unknown]> = [];

    // Separate simple properties from nested objects
    Object.entries(obj).forEach(([key, value]) => {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        // Nested object - will create sub-header
        nestedObjects.push([key, value]);
      } else if (
        Array.isArray(value) &&
        value.length > 0 &&
        value.every((item) => typeof item === 'object' && !Array.isArray(item))
      ) {
        // Array of objects - will create sub-header with special formatting
        nestedObjects.push([key, value]);
      } else {
        // Simple property (primitive or simple array) - will go in code block
        simpleProps[key] = value;
      }
    });

    // If there are simple properties, output them in a code block
    if (Object.keys(simpleProps).length > 0) {
      sections.push(formatCodeBlock(simpleProps));
      sections.push('');
    }

    // For each nested object or array of objects, create a sub-header and recurse
    nestedObjects.forEach(([key, value]) => {
      const headerLevel = '#'.repeat(Math.min(level, 6));
      sections.push(`${headerLevel} ${key}\n`);

      if (
        Array.isArray(value) &&
        value.length > 0 &&
        value.every((item) => typeof item === 'object' && !Array.isArray(item))
      ) {
        // Array of objects - use special formatting
        const list = value
          .map((item) => {
            if (item === null) return '- `null`';
            const kvPairs = Object.entries(item as Record<string, unknown>)
              .map(([k, v]) => `  - **${k}**: ${formatValue(v)}`)
              .join('\n');
            return kvPairs;
          })
          .join('\n\n');
        sections.push(list);
      } else {
        // Regular nested object - recurse
        const nestedObj = value as Record<string, unknown>;
        const nestedContent = this.convertNestedObject(
          nestedObj,
          currentDepth + 1,
          maxHeaderDepth,
          level + 1
        );
        sections.push(nestedContent);
      }

      sections.push('');
    });

    return sections.join('\n').trim();
  }

  /**
   * Convert object to key-value pairs with depth-aware nesting
   * @param obj Object to convert
   * @param currentDepth Current depth in hierarchy
   * @param maxHeaderDepth Maximum depth before switching to YAML
   * @returns Key-value formatted string
   */
  private convertToKeyValue(
    obj: Record<string, unknown>,
    currentDepth: number,
    maxHeaderDepth: number
  ): string {
    const lines: string[] = [];

    Object.entries(obj).forEach(([key, value]) => {
      if (value !== null && typeof value === 'object') {
        // Check for circular reference
        if (this.visited.has(value as object)) {
          lines.push(`- **${key}**: \`[Circular Reference]\``);
        } else if (Array.isArray(value)) {
          // Format arrays as JSON
          lines.push(`- **${key}**: ${formatValue(value)}`);
        } else {
          // Nested object - check if we should recurse or use YAML
          if (currentDepth + 1 > maxHeaderDepth) {
            // Convert to YAML
            const yamlBlock = convertToYAML(value as Record<string, unknown>);
            const indentedYaml = yamlBlock.split('\n').map(line => `  ${line}`).join('\n');
            lines.push(`- **${key}**:\n${indentedYaml}`);
          } else {
            // Recurse with key-value
            const nestedResult = this.convertToKeyValue(
              value as Record<string, unknown>,
              currentDepth + 1,
              maxHeaderDepth
            );
            const indentedResult = nestedResult.split('\n').map(line => `  ${line}`).join('\n');
            lines.push(`- **${key}**:\n${indentedResult}`);
          }
        }
      } else {
        // Primitive value
        lines.push(`- **${key}**: ${formatValue(value)}`);
      }
    });

    return lines.join('\n');
  }

  /**
   * Convert array to numbered list
   * @param arr Array to convert
   * @returns Markdown string
   */
  private convertArray(arr: unknown[]): string {
    return arr
      .map((item, index) => `${index + 1}. ${formatValue(item)}`)
      .join('\n');
  }
}
