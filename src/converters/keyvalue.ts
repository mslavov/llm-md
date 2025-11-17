/**
 * Key-Value Converter - converts simple objects to key-value lists
 */

import { Converter, ConversionOptions } from '../types';
import { formatValue } from '../utils';

export class KeyValueConverter implements Converter {
  private visited: WeakSet<object> = new WeakSet();

  /**
   * Convert data to key-value list format
   * @param data Data to convert
   * @param options Conversion options
   * @returns Markdown key-value list
   */
  convert(data: unknown, _options?: ConversionOptions): string {
    this.visited = new WeakSet(); // Reset for each conversion
    return this.convertValue(data, 0);
  }

  /**
   * Recursively convert values
   * @param value Value to convert
   * @param depth Current indentation depth
   * @returns Markdown string
   */
  private convertValue(value: unknown, depth: number): string {
    if (value === null) {
      return '`null`';
    }
    if (value === undefined) {
      return '`undefined`';
    }
    if (typeof value !== 'object') {
      return String(value);
    }

    if (Array.isArray(value)) {
      return this.convertArray(value, depth);
    }

    return this.convertObject(value as Record<string, unknown>, depth);
  }

  /**
   * Convert an object to key-value pairs
   * @param obj Object to convert
   * @param depth Current indentation depth
   * @returns Markdown string
   */
  private convertObject(obj: Record<string, unknown>, depth: number): string {
    // Check for circular reference
    if (this.visited.has(obj)) {
      return '`[Circular Reference]`';
    }
    this.visited.add(obj);

    const indent = '  '.repeat(depth);
    const lines: string[] = [];

    Object.entries(obj).forEach(([key, value]) => {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        // Nested object - add as sub-list
        lines.push(`${indent}- **${key}**:`);
        lines.push(this.convertObject(value as Record<string, unknown>, depth + 1));
      } else {
        // Simple value
        lines.push(`${indent}- **${key}**: ${formatValue(value)}`);
      }
    });

    return lines.join('\n');
  }

  /**
   * Convert an array to a numbered list
   * @param arr Array to convert
   * @param depth Current indentation depth
   * @returns Markdown string
   */
  private convertArray(arr: unknown[], depth: number): string {
    const indent = '  '.repeat(depth);
    return arr
      .map((item, i) => `${indent}${i + 1}. ${formatValue(item)}`)
      .join('\n');
  }
}
