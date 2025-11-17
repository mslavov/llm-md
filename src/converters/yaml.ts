/**
 * YAML Converter - converts deeply nested objects to YAML code blocks
 */

import { Converter, ConversionOptions } from '../types';
import { convertToYAML } from './shared';

export class YAMLConverter implements Converter {
  /**
   * Convert data to YAML format in a code block
   * @param data Data to convert
   * @param options Conversion options
   * @returns Markdown YAML code block
   */
  convert(data: unknown, _options?: ConversionOptions): string {
    return convertToYAML(data);
  }
}
