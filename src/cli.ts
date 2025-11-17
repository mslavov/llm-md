#!/usr/bin/env node

import * as fs from 'fs';
import minimist from 'minimist';
import { convert, convertVerbose } from './index';
import { Strategy, ConversionOptions } from './types';

const VERSION = require('../package.json').version;

const HELP_TEXT = `
llm-md v${VERSION}

Convert JSON to Markdown optimized for LLM consumption.

Usage:
  llm-md [input.json] [options]
  cat data.json | llm-md [options]

Options:
  -o, --output <file>    Write output to file (default: stdout)
  --verbose              Include metadata about conversion strategy
  --strategy <name>      Force specific strategy (table, yaml-block, key-value,
                         nested-headers, numbered-list)
  --max-depth <n>        Set maximum depth for analysis (default: 10)
  -h, --help             Show this help message
  -v, --version          Show version number

Examples:
  cat test.json | llm-md > test.md
  llm-md input.json -o output.md
  llm-md data.json --verbose --strategy table
  llm-md nested.json --max-depth 15
`;

interface CLIArgs extends minimist.ParsedArgs {
  h?: boolean;
  help?: boolean;
  v?: boolean;
  version?: boolean;
  o?: string;
  output?: string;
  verbose?: boolean;
  strategy?: string;
  'max-depth'?: number;
}

function parseArgs(): CLIArgs {
  return minimist(process.argv.slice(2), {
    string: ['output', 'o', 'strategy'],
    boolean: ['help', 'h', 'version', 'v', 'verbose'],
    alias: {
      h: 'help',
      v: 'version',
      o: 'output'
    }
  }) as CLIArgs;
}

function showHelp(): void {
  console.log(HELP_TEXT);
  process.exit(0);
}

function showVersion(): void {
  console.log(VERSION);
  process.exit(0);
}

async function readInput(filePath?: string): Promise<string> {
  if (filePath) {
    // Read from file
    try {
      return fs.readFileSync(filePath, 'utf-8');
    } catch (error) {
      throw new Error(`Failed to read file '${filePath}': ${(error as Error).message}`);
    }
  } else {
    // Read from stdin
    return new Promise((resolve, reject) => {
      let data = '';

      process.stdin.setEncoding('utf-8');

      process.stdin.on('data', (chunk) => {
        data += chunk;
      });

      process.stdin.on('end', () => {
        if (!data) {
          reject(new Error('No input provided. Use --help for usage information.'));
        } else {
          resolve(data);
        }
      });

      process.stdin.on('error', (error) => {
        reject(new Error(`Failed to read from stdin: ${error.message}`));
      });
    });
  }
}

function writeOutput(content: string, filePath?: string): void {
  if (filePath) {
    // Write to file
    try {
      fs.writeFileSync(filePath, content, 'utf-8');
    } catch (error) {
      throw new Error(`Failed to write to file '${filePath}': ${(error as Error).message}`);
    }
  } else {
    // Write to stdout
    process.stdout.write(content);
  }
}

function buildOptions(args: CLIArgs): ConversionOptions {
  const options: ConversionOptions = {};

  if (args.verbose) {
    options.verbose = true;
  }

  if (args.strategy) {
    const validStrategies = ['table', 'yaml-block', 'key-value', 'nested-headers', 'numbered-list'];
    if (!validStrategies.includes(args.strategy)) {
      throw new Error(`Invalid strategy '${args.strategy}'. Must be one of: ${validStrategies.join(', ')}`);
    }
    options.forceStrategy = args.strategy as Strategy;
  }

  if (args['max-depth'] !== undefined) {
    const maxDepth = Number(args['max-depth']);
    if (isNaN(maxDepth) || maxDepth < 1 || !Number.isInteger(maxDepth)) {
      throw new Error(`Invalid max-depth '${args['max-depth']}'. Must be a positive integer.`);
    }
    options.maxDepth = maxDepth;
  }

  return options;
}

async function main(): Promise<void> {
  try {
    const args = parseArgs();

    // Handle help and version flags
    if (args.help) {
      showHelp();
      return;
    }

    if (args.version) {
      showVersion();
      return;
    }

    // Get input file path (first positional argument)
    const inputFile = args._[0] as string | undefined;

    // Read input
    const input = await readInput(inputFile);

    // Parse JSON
    let data: unknown;
    try {
      data = JSON.parse(input);
    } catch (error) {
      throw new Error(`Invalid JSON: ${(error as Error).message}`);
    }

    // Build conversion options
    const options = buildOptions(args);

    // Convert
    let output: string;
    if (args.verbose) {
      const result = convertVerbose(data, options);
      output = result.markdown;
      if (result.metadata) {
        output += `\n\n---\n\n**Conversion Metadata:**\n- Strategy: ${result.metadata.strategy}\n- Confidence: ${result.metadata.confidence.toFixed(2)}\n- Depth: ${result.metadata.depth}\n- Tokens: ${result.metadata.tokensEstimate}\n`;
      }
    } else {
      output = convert(data, options);
    }

    // Get output file path
    const outputFile = args.output;

    // Write output
    writeOutput(output, outputFile);

    // Exit successfully
    process.exit(0);
  } catch (error) {
    console.error(`Error: ${(error as Error).message}`);
    process.exit(1);
  }
}

// Run CLI
main();
