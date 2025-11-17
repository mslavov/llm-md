/**
 * Headers Converter - converts medium-depth objects to hierarchical headers
 */

import { Converter, ConversionOptions } from '../types';
import { formatValue } from '../utils';

export class HeadersConverter implements Converter {
  /**
   * Convert data to hierarchical headers format
   * @param data Data to convert
   * @param options Conversion options
   * @returns Markdown with hierarchical headers
   */
  convert(data: unknown, _options?: ConversionOptions): string {
    return this.convertValue(data, 2);
  }

  /**
   * Recursively convert values with headers
   * @param data Data to convert
   * @param level Current header level (2-6)
   * @returns Markdown string
   */
  private convertValue(data: unknown, level: number): string {
    if (data === null || data === undefined || typeof data !== 'object') {
      return String(data);
    }

    if (Array.isArray(data)) {
      return this.convertArray(data);
    }

    return this.convertObject(data as Record<string, unknown>, level);
  }

  /**
   * Convert an object with headers for each key
   * @param obj Object to convert
   * @param level Current header level
   * @returns Markdown string
   */
  private convertObject(obj: Record<string, unknown>, level: number): string {
    const sections: string[] = [];
    const headerLevel = '#'.repeat(Math.min(level, 6)); // Max h6

    Object.entries(obj).forEach(([key, value]) => {
      sections.push(`${headerLevel} ${key}\n`);

      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        // Nested object - recurse with increased level
        const nestedObj = value as Record<string, unknown>;
        const nestedContent = this.convertNestedObject(nestedObj);
        sections.push(nestedContent);
      } else if (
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
        // Simple value or regular array
        sections.push(`- **${key}**: ${formatValue(value)}`);
      }

      sections.push(''); // Add blank line between sections
    });

    return sections.join('\n').trim();
  }

  /**
   * Convert nested object as key-value pairs
   * @param obj Object to convert
   * @returns Markdown string
   */
  private convertNestedObject(obj: Record<string, unknown>): string {
    const lines: string[] = [];

    Object.entries(obj).forEach(([key, value]) => {
      lines.push(`- **${key}**: ${formatValue(value)}`);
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
