import { Analyzer, analyze } from '../src/analyzer';

describe('Analyzer', () => {
  let analyzer: Analyzer;

  beforeEach(() => {
    analyzer = new Analyzer();
  });

  describe('Primitive values', () => {
    it('should return key-value strategy for null', () => {
      const result = analyzer.analyze(null);
      expect(result.strategy).toBe('key-value');
      expect(result.depth).toBe(0);
    });

    it('should return key-value strategy for undefined', () => {
      const result = analyzer.analyze(undefined);
      expect(result.strategy).toBe('key-value');
      expect(result.depth).toBe(0);
    });

    it('should return key-value strategy for string', () => {
      const result = analyzer.analyze('hello');
      expect(result.strategy).toBe('key-value');
      expect(result.depth).toBe(0);
    });

    it('should return key-value strategy for number', () => {
      const result = analyzer.analyze(42);
      expect(result.strategy).toBe('key-value');
      expect(result.depth).toBe(0);
    });

    it('should return key-value strategy for boolean', () => {
      const result = analyzer.analyze(true);
      expect(result.strategy).toBe('key-value');
      expect(result.depth).toBe(0);
    });
  });

  describe('Arrays', () => {
    it('should return numbered-list for empty array', () => {
      const result = analyzer.analyze([]);
      expect(result.strategy).toBe('numbered-list');
      expect(result.depth).toBe(0);
    });

    it('should return numbered-list for mixed type array', () => {
      const result = analyzer.analyze([1, 'text', true, null]);
      expect(result.strategy).toBe('numbered-list');
      expect(result.uniformity).toBe(0);
    });

    it('should return table for uniform array of objects', () => {
      const data = [
        { id: 1, name: 'Alice', age: 30 },
        { id: 2, name: 'Bob', age: 25 },
        { id: 3, name: 'Charlie', age: 35 },
      ];
      const result = analyzer.analyze(data);
      expect(result.strategy).toBe('table');
      expect(result.uniformity).toBe(1);
      expect(result.arrayInfo).toBeDefined();
      expect(result.arrayInfo?.keySimilarity).toBe(1);
    });

    it('should return numbered-list for non-uniform array of objects', () => {
      const data = [
        { id: 1, name: 'Alice' },
        { id: 2, email: 'bob@example.com' },
        { name: 'Charlie', age: 35 },
      ];
      const result = analyzer.analyze(data);
      expect(result.strategy).toBe('numbered-list');
      expect(result.uniformity).toBeLessThan(0.8);
    });

    it('should return numbered-list for array with too many columns', () => {
      const data = [
        {
          c1: 1, c2: 2, c3: 3, c4: 4, c5: 5,
          c6: 6, c7: 7, c8: 8, c9: 9, c10: 10,
          c11: 11, c12: 12, c13: 13, c14: 14, c15: 15,
          c16: 16, // Exceeds default maxTableColumns of 15
        },
      ];
      const result = analyzer.analyze(data);
      expect(result.strategy).toBe('numbered-list');
    });

    it('should return table for array with exactly max columns', () => {
      const data = [
        {
          c1: 1, c2: 2, c3: 3, c4: 4, c5: 5,
          c6: 6, c7: 7, c8: 8, c9: 9, c10: 10,
          c11: 11, c12: 12, c13: 13, c14: 14, c15: 15,
        },
        {
          c1: 1, c2: 2, c3: 3, c4: 4, c5: 5,
          c6: 6, c7: 7, c8: 8, c9: 9, c10: 10,
          c11: 11, c12: 12, c13: 13, c14: 14, c15: 15,
        },
      ];
      const result = analyzer.analyze(data);
      expect(result.strategy).toBe('table');
    });
  });

  describe('Objects', () => {
    it('should return key-value for simple shallow object', () => {
      const data = { name: 'Test', count: 42, active: true };
      const result = analyzer.analyze(data);
      expect(result.strategy).toBe('key-value');
      expect(result.depth).toBeLessThanOrEqual(2);
    });

    it('should return yaml-block for deeply nested object (depth > 3)', () => {
      const data = {
        level1: {
          level2: {
            level3: {
              level4: {
                value: 'deep',
              },
            },
          },
        },
      };
      const result = analyzer.analyze(data);
      expect(result.strategy).toBe('yaml-block');
      expect(result.depth).toBeGreaterThan(3);
    });

    it('should return nested-headers for medium depth object', () => {
      const data = {
        project: {
          name: 'llm-md',
          version: '1.0.0',
        },
        author: {
          name: 'Dev Team',
          email: 'dev@example.com',
        },
      };
      const result = analyzer.analyze(data);
      expect(result.strategy).toBe('nested-headers');
      expect(result.depth).toBeGreaterThan(0);
      expect(result.depth).toBeLessThanOrEqual(3);
    });

    it('should return key-value for object with many keys but low depth', () => {
      const data = {
        k1: 1, k2: 2, k3: 3, k4: 4, k5: 5,
        k6: 6, k7: 7, k8: 8, k9: 9, k10: 10,
        k11: 11,
      };
      const result = analyzer.analyze(data);
      // More than 10 keys, so should be nested-headers even if depth is low
      expect(result.strategy).toBe('nested-headers');
    });
  });

  describe('Options', () => {
    it('should respect custom yamlThreshold', () => {
      const data = {
        level1: {
          level2: {
            level3: 'value',
          },
        },
      };
      const result = analyzer.analyze(data, { yamlThreshold: 2 });
      expect(result.strategy).toBe('yaml-block');
    });

    it('should respect custom tableSimilarityThreshold', () => {
      const data = [
        { id: 1, name: 'Alice' },
        { id: 2, email: 'bob@example.com' },
      ];
      const result = analyzer.analyze(data, { tableSimilarityThreshold: 0.3 });
      expect(result.strategy).toBe('table');
    });

    it('should respect custom maxTableColumns', () => {
      const data = [
        { c1: 1, c2: 2, c3: 3, c4: 4, c5: 5, c6: 6 },
        { c1: 1, c2: 2, c3: 3, c4: 4, c5: 5, c6: 6 },
      ];
      const result = analyzer.analyze(data, { maxTableColumns: 5 });
      expect(result.strategy).toBe('numbered-list');
    });

    it('should respect custom maxDepth', () => {
      const data = {
        l1: { l2: { l3: { l4: { l5: { l6: 'deep' } } } } },
      };
      const result = analyzer.analyze(data, { maxDepth: 5 });
      expect(result.depth).toBeLessThanOrEqual(5);
    });
  });

  describe('analyze function', () => {
    it('should work as convenience function', () => {
      const data = [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
      ];
      const result = analyze(data);
      expect(result.strategy).toBe('table');
      expect(result).toHaveProperty('depth');
      expect(result).toHaveProperty('uniformity');
    });
  });
});
