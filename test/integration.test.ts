import { convert, convertVerbose, analyze } from '../src/index';

describe('Integration Tests', () => {
  describe('convert() - Simple API', () => {
    it('should convert uniform array to table', () => {
      const data = [
        { id: 1, name: 'Alice', role: 'admin' },
        { id: 2, name: 'Bob', role: 'user' },
      ];
      const result = convert(data);
      expect(result).toContain('| id | name | role |');
      expect(result).toContain('| 1 | Alice | admin |');
      expect(result).toContain('| 2 | Bob | user |');
    });

    it('should convert simple object to key-value list', () => {
      const data = { name: 'Test', count: 42, active: true };
      const result = convert(data);
      expect(result).toContain('- **name**: Test');
      expect(result).toContain('- **count**: 42');
      expect(result).toContain('- **active**: true');
    });

    it('should convert very deep nesting to pure YAML (depth > 6)', () => {
      const data = {
        l1: {
          l2: {
            l3: {
              l4: {
                l5: {
                  l6: {
                    l7: 'very deep',
                  },
                },
              },
            },
          },
        },
      };
      const result = convert(data);
      expect(result).toContain('```yaml');
      expect(result).toContain('l7: very deep');
    });

    it('should convert medium-deep nesting to hybrid headers+YAML (depth > 5)', () => {
      const data = {
        app: {
          settings: {
            theme: {
              colors: {
                palette: {
                  primary: {
                    main: 'dark',
                  },
                },
              },
            },
            features: {
              chat: true,
              video: false,
            },
          },
        },
      };
      const result = convert(data);
      expect(result).toContain('## app'); // Top level uses headers
      expect(result).toContain('### settings');
      expect(result).toContain('#### theme');
      expect(result).toContain('##### colors');
      expect(result).toContain('###### palette');
      expect(result).toContain('```yaml'); // Deep nested uses YAML
      expect(result).toContain('main: dark');
      expect(result).toContain('#### features'); // Features is at depth 3
      expect(result).toContain('chat: true'); // In code block, not as header
      expect(result).toContain('video: false');
    });

    it('should convert mixed array to numbered list', () => {
      const data = [1, 'text', { key: 'value' }, null];
      const result = convert(data);
      expect(result).toContain('1. `1`');
      expect(result).toContain('2. `"text"`');
      expect(result).toContain('3. `{"key":"value"}`');
      expect(result).toContain('4. `null`');
    });

    it('should convert medium-depth object to nested headers with code blocks', () => {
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
      const result = convert(data);
      expect(result).toContain('## project');
      expect(result).toContain('name: llm-md'); // In code block
      expect(result).toContain('version: 1.0.0'); // In code block
      expect(result).toContain('## author');
      expect(result).toContain('name: Dev Team'); // In code block
      expect(result).toContain('email: dev@example.com'); // In code block
    });
  });

  describe('convertVerbose() - With Metadata', () => {
    it('should return markdown and metadata', () => {
      const data = [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
      ];
      const result = convertVerbose(data, { verbose: true });
      expect(result.markdown).toBeDefined();
      expect(result.metadata).toBeDefined();
      expect(result.metadata?.strategy).toBe('table');
      expect(result.metadata?.depth).toBeGreaterThanOrEqual(0);
      expect(result.metadata?.confidence).toBeGreaterThan(0);
      expect(result.metadata?.tokensEstimate).toBeGreaterThan(0);
    });

    it('should not return metadata without verbose option', () => {
      const data = { name: 'Test' };
      const result = convertVerbose(data);
      expect(result.markdown).toBeDefined();
      expect(result.metadata).toBeUndefined();
    });
  });

  describe('Strategy Detection', () => {
    it('should detect table strategy for uniform arrays', () => {
      const data = [
        { id: 1, name: 'A' },
        { id: 2, name: 'B' },
      ];
      const analysis = analyze(data);
      expect(analysis.strategy).toBe('table');
    });

    it('should detect key-value strategy for simple objects', () => {
      const data = { name: 'Test', value: 123 };
      const analysis = analyze(data);
      expect(analysis.strategy).toBe('key-value');
    });

    it('should detect yaml-block strategy for very deep nesting (depth > 15)', () => {
      const data = {
        l1: { l2: { l3: { l4: { l5: { l6: { l7: { l8: { l9: { l10: { l11: { l12: { l13: { l14: { l15: { l16: 'extremely deep' } } } } } } } } } } } } } } },
      };
      const analysis = analyze(data, { maxDepth: 20 }); // Need to allow deeper analysis
      expect(analysis.strategy).toBe('yaml-block');
      expect(analysis.depth).toBeGreaterThan(15);
    });

    it('should detect hybrid strategy for medium-deep nesting (depth 2-15)', () => {
      const data = {
        l1: { l2: { l3: { l4: { l5: { l6: { l7: 'deep but uses hybrid mode' } } } } } },
      };
      const analysis = analyze(data);
      expect(analysis.strategy).toBe('hybrid');
    });

    it('should detect numbered-list strategy for mixed arrays', () => {
      const data = [1, 'text', true];
      const analysis = analyze(data);
      expect(analysis.strategy).toBe('numbered-list');
    });

    it('should detect hybrid strategy for medium depth', () => {
      const data = {
        section1: { key: 'value' },
        section2: { key: 'value' },
      };
      const analysis = analyze(data);
      expect(analysis.strategy).toBe('hybrid');
    });
  });

  describe('Force Strategy Option', () => {
    it('should force table strategy', () => {
      const data = { name: 'Test' };
      const result = convertVerbose(data, {
        forceStrategy: 'table',
        verbose: true,
      });
      expect(result.metadata?.strategy).toBe('table');
    });

    it('should force yaml-block strategy', () => {
      const data = { name: 'Test' };
      const result = convertVerbose(data, {
        forceStrategy: 'yaml-block',
        verbose: true,
      });
      expect(result.metadata?.strategy).toBe('yaml-block');
      expect(result.markdown).toContain('```yaml');
    });

    it('should force numbered-list strategy', () => {
      const data = [{ id: 1 }, { id: 2 }];
      const result = convertVerbose(data, {
        forceStrategy: 'numbered-list',
        verbose: true,
      });
      expect(result.metadata?.strategy).toBe('numbered-list');
      expect(result.markdown).toMatch(/^\d+\./);
    });
  });

  describe('Edge Cases', () => {
    it('should handle null', () => {
      const result = convert(null);
      expect(result).toContain('`null`');
    });

    it('should handle undefined', () => {
      const result = convert(undefined);
      expect(result).toContain('`undefined`');
    });

    it('should handle primitive string', () => {
      const result = convert('hello');
      expect(result).toBe('hello');
    });

    it('should handle primitive number', () => {
      const result = convert(42);
      expect(result).toBe('42');
    });

    it('should handle empty object', () => {
      const result = convert({});
      expect(result).toBe('');
    });

    it('should handle empty array', () => {
      const result = convert([]);
      expect(result).toBe('');
    });

    it('should handle special characters in strings', () => {
      const data = [
        { text: 'foo|bar' },
        { text: 'baz|qux' },
      ];
      const result = convert(data);
      expect(result).toContain('foo\\|bar');
    });

    it('should handle circular references without crashing', () => {
      const data: any = { name: 'Test' };
      data.self = data; // Create circular reference

      // Should not throw an error
      expect(() => convert(data)).not.toThrow();
    });
  });

  describe('Real-World Examples', () => {
    it('should convert GitHub repository data', () => {
      const data = {
        name: 'llm-md',
        description: 'Convert JSON to Markdown for LLMs',
        stars: 100,
        language: 'TypeScript',
        owner: {
          name: 'Developer',
          email: 'dev@example.com',
        },
      };
      const result = convert(data);
      expect(result).toContain('name: llm-md'); // Simple props in code block
      expect(result).toContain('description: Convert JSON to Markdown for LLMs');
      expect(result).toContain('stars: 100');
      expect(result).toContain('language: TypeScript');
      expect(result).toContain('## owner'); // Nested object gets header
      expect(result).toContain('name: Developer'); // Owner props in code block
    });

    it('should convert API response with users list', () => {
      const data = {
        status: 'success',
        data: {
          users: [
            { id: 1, username: 'alice', email: 'alice@example.com' },
            { id: 2, username: 'bob', email: 'bob@example.com' },
          ],
          total: 2,
        },
      };
      const result = convert(data);
      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThan(0);
    });

    it('should convert configuration object', () => {
      const data = {
        database: {
          host: 'localhost',
          port: 5432,
          credentials: {
            username: 'admin',
            password: '****',
          },
        },
        cache: {
          enabled: true,
          ttl: 3600,
        },
      };
      const result = convert(data);
      expect(result).toContain('database');
      expect(result).toContain('cache');
    });
  });

  describe('Custom Options', () => {
    it('should respect maxTableColumns', () => {
      const data = [
        { c1: 1, c2: 2, c3: 3, c4: 4, c5: 5, c6: 6 },
      ];
      const result = convert(data, { maxTableColumns: 3 });
      // Should not be a table due to column limit
      expect(result).toContain('`');
    });

    it('should respect yamlThreshold', () => {
      const data = {
        l1: { l2: { l3: 'value' } },
      };
      const result = convert(data, { yamlThreshold: 2 });
      expect(result).toContain('```yaml');
    });

    it('should respect tableSimilarityThreshold', () => {
      const data = [
        { id: 1, name: 'A' },
        { id: 2, email: 'b@example.com' },
      ];
      const result = convert(data, { tableSimilarityThreshold: 0.3 });
      expect(result).toContain('|');
    });
  });
});
