/**
 * YAML Converter - converts deeply nested objects to YAML code blocks
 */

import * as yaml from 'js-yaml';
import { Converter, ConversionOptions } from '../types';

export class YAMLConverter implements Converter {
  /**
   * Convert data to YAML format in a code block
   * @param data Data to convert
   * @param options Conversion options
   * @returns Markdown YAML code block
   */
  convert(data: unknown, _options?: ConversionOptions): string {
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
}
