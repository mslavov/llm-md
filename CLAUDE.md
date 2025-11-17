# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

llm-md is a TypeScript library that converts JSON to Markdown formats optimized for LLM consumption. The library automatically detects JSON structure and selects from 5 research-backed conversion strategies to maximize LLM comprehension accuracy while maintaining token efficiency.

## Development Commands

```bash
# Build the project (TypeScript compilation)
npm run build

# Run all tests
npm test

# Run tests with coverage report (minimum 80% required)
npm run test:coverage

# Run a single test file
npx jest test/analyzer.test.ts

# Run tests matching a pattern
npx jest --testNamePattern="should convert uniform array"

# Lint the codebase
npm run lint

# Watch mode for tests during development
npx jest --watch
```

## Architecture

### Core Design Pattern: Strategy Pattern + Analyzer

The library uses a two-phase conversion process:

1. **Analysis Phase** (`src/analyzer.ts`): Examines JSON structure (depth, uniformity, key similarity) and selects optimal conversion strategy
2. **Conversion Phase** (`src/converters/`): Delegates to the appropriate converter based on strategy

### Strategy Selection Logic (Key Thresholds)

These thresholds are research-backed and critical to maintain:

- **Table Strategy**: Triggered when arrays have >80% key similarity (`tableSimilarityThreshold`), ≤15 columns (`maxTableColumns`), and ≥2 items
- **YAML Block Strategy**: Triggered when object depth >15 (`yamlThreshold`, increased from 3 to support hybrid mode)
- **Key-Value Strategy**: Triggered when object depth ≤1 and ≤10 keys
- **Hybrid Strategy**: Triggered when object depth is 2-15 OR >10 keys
  - Uses Markdown headers for top-level structure
  - Automatically transitions to YAML blocks for deeply nested sub-objects (depth > `maxHeaderDepth`, default 5)
  - Provides best of both worlds: navigation via headers + clean YAML for complexity
  - This is now the preferred strategy for most complex JSON structures
- **Numbered List Strategy**: Fallback for mixed-type arrays or non-uniform data

### Converter Architecture

Each converter implements the `Converter` interface:

```typescript
interface Converter {
  convert(data: unknown, options?: ConversionOptions): string;
}
```

**Converters are stateless except `KeyValueConverter` and `HybridConverter`** which maintain a `WeakSet` for circular reference detection. When adding features to converters:

- **TableConverter**: Handles cell formatting (booleans as ✓/✗, null as \`null\`, objects as JSON strings), pipe escaping
- **KeyValueConverter**: Handles circular references with `WeakSet`, recursive nesting with indentation
- **YAMLConverter**: Wraps js-yaml with fallback to JSON on error
- **HybridConverter (HYBRID)**: Limits headers to h6 (##-######), handles arrays of objects specially, **NOW USES YAML blocks for deeply nested sub-objects** (depth > `maxHeaderDepth`). Maintains `WeakSet` for circular reference detection.
- **ListConverter**: Wraps primitives in backticks, preserves type information (quotes strings)

### Circular Reference Handling

`KeyValueConverter` and `HybridConverter` both implement circular reference detection because they recursively traverse nested objects. Other converters either:
- Don't recurse (TableConverter, ListConverter)
- Delegate to js-yaml which handles it (YAMLConverter)

The `visited` WeakSet is reset on each `convert()` call to prevent state leakage. HybridConverter specifically checks for circular references in `convertNestedObject()` before determining whether to use key-value or YAML formatting.

### Utility Functions (`src/utils.ts`)

Critical utilities that converters depend on:

- `getMaxDepth()`: Recursive depth calculation with circular reference protection via WeakSet
- `calculateKeySimilarity()`: Computes uniformity score (1/uniqueKeySets.size) for array-to-table decision
- `formatCellValue()`: Table-specific formatting (boolean → ✓/✗, escapes pipes)
- `formatValue()`: General-purpose formatting (preserves type info with backticks)

## Testing Strategy

### Test Organization

- `test/analyzer.test.ts`: 100% coverage target for strategy detection logic (currently 97.29%)
- `test/converters/converters.test.ts`: Unit tests for each converter in isolation
- `test/integration.test.ts`: End-to-end tests with real-world data structures

### Coverage Requirements

Minimum 80% across all metrics (statements, branches, functions, lines). Current: 89.35% total.

**Focus areas for maintaining coverage:**
- Edge cases: null, undefined, empty arrays/objects, circular references
- Boundary conditions: exactly 80% similarity, exactly 15 columns, depth thresholds
- Special characters: pipes in strings, newlines in table cells

### Running Focused Tests

```bash
# Test specific converter
npx jest -t "TableConverter"

# Test specific scenario
npx jest -t "should handle circular references"

# Update snapshots if output format changes intentionally
npx jest -u
```

## Type Safety Notes

- All converters accept `unknown` for maximum flexibility, then narrow with type guards
- The analyzer returns `AnalysisResult` which includes confidence scoring
- Options are typed with `ConversionOptions` interface - never add required fields (breaks zero-config promise)

## Research-Backed Thresholds

**Do not change these without empirical justification:**

- 80% key similarity: Empirically optimal for table vs list decision
- 15 columns max: Tables become unreadable beyond this width
- Depth > 3 for YAML: YAML achieves 62% accuracy vs 43% for alternatives on deep nesting
- Boolean rendering as ✓/✗: Improves table readability without ambiguity

These are documented in `tmp/research.md` with citations.

## Adding New Converters

1. Create converter in `src/converters/`
2. Implement `Converter` interface
3. Add to strategy selection in `src/analyzer.ts`
4. Add to switch statement in `src/index.ts`
5. Add comprehensive unit tests
6. Update `Strategy` type in `src/types.ts`

## Common Pitfalls

1. **Forgetting to reset state**: If adding stateful converters, reset in `convert()` method
2. **Assuming depth calculation is cheap**: `getMaxDepth()` traverses entire structure - results are not cached
3. **Modifying thresholds without tests**: Strategy selection changes can break existing use cases
4. **Not handling circular references**: Add WeakSet tracking if converter recurses on objects
5. **Changing table formatting**: Boolean ✓/✗ and null \`null\` are load-bearing for LLM comprehension

## Performance Considerations

- Target: <100ms for 1MB JSON files
- `getMaxDepth()` has early termination at configurable `maxDepth` (default 10) to prevent runaway recursion
- Converters are instantiated per-call (not singleton) to ensure thread safety and state isolation
- Token estimation uses simple heuristic (length/4) - accurate enough for relative comparisons
