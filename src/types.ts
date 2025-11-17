/**
 * Result of a JSON to Markdown conversion
 */
export interface ConversionResult {
  /** The generated Markdown string */
  markdown: string;
  /** Optional metadata about the conversion */
  metadata?: {
    /** The conversion strategy that was used */
    strategy: Strategy;
    /** Maximum nesting depth found in the data */
    depth: number;
    /** Confidence score for strategy selection (0-1) */
    confidence: number;
    /** Estimated token count for the output */
    tokensEstimate?: number;
  };
}

/**
 * Available conversion strategies
 */
export type Strategy =
  | 'table'           // Markdown table for uniform arrays
  | 'key-value'       // Key-value list for simple objects
  | 'yaml-block'      // YAML code block for deep nesting
  | 'hybrid'          // Hybrid: headers + code blocks + YAML for medium depth
  | 'numbered-list';  // Numbered list for mixed arrays

/**
 * Result of analyzing JSON structure
 */
export interface AnalysisResult {
  /** The recommended conversion strategy */
  strategy: Strategy;
  /** Maximum nesting depth */
  depth: number;
  /** Uniformity score (0-1, higher = more uniform) */
  uniformity: number;
  /** Information about arrays (if applicable) */
  arrayInfo?: {
    /** Number of items in the array */
    length: number;
    /** Key similarity score (0-1, higher = more similar) */
    keySimilarity: number;
    /** Average number of keys per object */
    averageKeys: number;
  };
}

/**
 * Options for customizing conversion behavior
 */
export interface ConversionOptions {
  /** Return metadata about the conversion */
  verbose?: boolean;
  /** Override automatic strategy detection */
  forceStrategy?: Strategy;
  /** Maximum columns to allow in tables (default: 15) */
  maxTableColumns?: number;
  /** Maximum depth to traverse (default: 10) */
  maxDepth?: number;
  /** Depth threshold to trigger YAML block (default: 3) */
  yamlThreshold?: number;
  /** Minimum key similarity for table conversion (default: 0.8) */
  tableSimilarityThreshold?: number;
  /** Maximum depth for header nesting before switching to YAML blocks (default: 5) */
  maxHeaderDepth?: number;
}

/**
 * Internal converter interface
 */
export interface Converter {
  convert(data: unknown, options?: ConversionOptions): string;
}
