/**
 * Table Converter - converts uniform arrays to Markdown tables
 */

import { Converter, ConversionOptions } from '../types';
import { formatCellValue, getAllKeys } from '../utils';

export class TableConverter implements Converter {
  /**
   * Convert an array of objects to a Markdown table
   * @param data Array to convert
   * @param options Conversion options
   * @returns Markdown table string
   */
  convert(data: unknown, _options?: ConversionOptions): string {
    if (!Array.isArray(data) || data.length === 0) {
      return '';
    }

    // Get all unique keys across all objects
    const keys = getAllKeys(data);

    if (keys.length === 0) {
      return '';
    }

    // Build header row
    const header = `| ${keys.join(' | ')} |`;

    // Build separator row
    const separator = `|${keys.map(() => '----').join('|')}|`;

    // Build data rows
    const rows = data.map((item) => {
      const cells = keys.map((key) => {
        if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
          const obj = item as Record<string, unknown>;
          return formatCellValue(obj[key]);
        }
        return '';
      });
      return `| ${cells.join(' | ')} |`;
    });

    return [header, separator, ...rows].join('\n');
  }
}
