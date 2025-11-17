/**
 * Main API for llm-md library
 * Convert JSON to Markdown optimized for LLM consumption
 */

import { ConversionResult, ConversionOptions } from './types';
import { Analyzer } from './analyzer';
import { TableConverter } from './converters/table';
import { KeyValueConverter } from './converters/keyvalue';
import { YAMLConverter } from './converters/yaml';
import { HeadersConverter } from './converters/headers';
import { ListConverter } from './converters/list';
import { estimateTokens } from './utils';

// Export types and analyzer for advanced usage
export { ConversionResult, ConversionOptions, Strategy, AnalysisResult } from './types';
export { analyze, Analyzer } from './analyzer';

/**
 * Convert JSON data to Markdown format optimized for LLMs
 * @param data JSON data to convert
 * @param options Conversion options
 * @returns Markdown string
 */
export function convert(data: unknown, options?: ConversionOptions): string {
  const result = convertVerbose(data, options);
  return result.markdown;
}

/**
 * Convert JSON data to Markdown with metadata about the conversion
 * @param data JSON data to convert
 * @param options Conversion options
 * @returns Conversion result with markdown and metadata
 */
export function convertVerbose(
  data: unknown,
  options?: ConversionOptions
): ConversionResult {
  // Analyze data to determine strategy
  const analyzer = new Analyzer();
  const analysis = analyzer.analyze(data, options);

  // Use forced strategy if provided
  const strategy = options?.forceStrategy ?? analysis.strategy;

  // Select appropriate converter
  let markdown: string;

  switch (strategy) {
    case 'table':
      markdown = new TableConverter().convert(data, options);
      break;
    case 'key-value':
      markdown = new KeyValueConverter().convert(data, options);
      break;
    case 'yaml-block':
      markdown = new YAMLConverter().convert(data, options);
      break;
    case 'nested-headers':
      markdown = new HeadersConverter().convert(data, options);
      break;
    case 'numbered-list':
      markdown = new ListConverter().convert(data, options);
      break;
    case 'hybrid':
      // Hybrid strategy - use nested headers as fallback
      markdown = new HeadersConverter().convert(data, options);
      break;
    default:
      // Fallback to key-value for unknown strategies
      markdown = new KeyValueConverter().convert(data, options);
  }

  // Build result
  const result: ConversionResult = {
    markdown,
  };

  // Add metadata if verbose mode is enabled
  if (options?.verbose) {
    result.metadata = {
      strategy,
      depth: analysis.depth,
      confidence: analysis.uniformity,
      tokensEstimate: estimateTokens(markdown),
    };
  }

  return result;
}

// Default export for convenience
export default convert;
