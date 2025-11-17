import { TableConverter } from '../../src/converters/table';
import { KeyValueConverter } from '../../src/converters/keyvalue';
import { YAMLConverter } from '../../src/converters/yaml';
import { HeadersConverter } from '../../src/converters/headers';
import { ListConverter } from '../../src/converters/list';

describe('TableConverter', () => {
  let converter: TableConverter;

  beforeEach(() => {
    converter = new TableConverter();
  });

  it('should convert uniform array to table', () => {
    const data = [
      { id: 1, name: 'Alice', age: 30 },
      { id: 2, name: 'Bob', age: 25 },
    ];
    const result = converter.convert(data);
    expect(result).toContain('| id | name | age |');
    expect(result).toContain('| 1 | Alice | 30 |');
    expect(result).toContain('| 2 | Bob | 25 |');
  });

  it('should handle empty array', () => {
    const result = converter.convert([]);
    expect(result).toBe('');
  });

  it('should handle boolean values with checkmarks', () => {
    const data = [{ active: true, verified: false }];
    const result = converter.convert(data);
    expect(result).toContain('✓');
    expect(result).toContain('✗');
  });

  it('should handle null values', () => {
    const data = [{ name: 'Test', value: null }];
    const result = converter.convert(data);
    expect(result).toContain('`null`');
  });

  it('should escape pipe characters', () => {
    const data = [{ text: 'foo|bar' }];
    const result = converter.convert(data);
    expect(result).toContain('foo\\|bar');
  });

  it('should handle objects in cells', () => {
    const data = [{ id: 1, meta: { foo: 'bar' } }];
    const result = converter.convert(data);
    expect(result).toContain('`{"foo":"bar"}`');
  });

  it('should handle missing keys', () => {
    const data = [
      { id: 1, name: 'Alice' },
      { id: 2 }, // missing name
    ];
    const result = converter.convert(data);
    expect(result).toContain('| id | name |');
    expect(result).toContain('| 2 |  |'); // Empty cell for missing name
  });
});

describe('KeyValueConverter', () => {
  let converter: KeyValueConverter;

  beforeEach(() => {
    converter = new KeyValueConverter();
  });

  it('should convert simple object to key-value list', () => {
    const data = { name: 'John', email: 'john@example.com', active: true };
    const result = converter.convert(data);
    expect(result).toContain('- **name**: John');
    expect(result).toContain('- **email**: john@example.com');
    expect(result).toContain('- **active**: true');
  });

  it('should handle nested objects', () => {
    const data = {
      user: {
        name: 'Alice',
        profile: {
          age: 30,
        },
      },
    };
    const result = converter.convert(data);
    expect(result).toContain('- **user**:');
    expect(result).toContain('- **name**: Alice');
  });

  it('should handle null values', () => {
    const data = { value: null };
    const result = converter.convert(data);
    expect(result).toContain('`null`');
  });

  it('should handle undefined values', () => {
    const data = { value: undefined };
    const result = converter.convert(data);
    expect(result).toContain('`undefined`');
  });

  it('should handle arrays as values', () => {
    const data = { items: [1, 2, 3] };
    const result = converter.convert(data);
    expect(result).toContain('`[1,2,3]`');
  });

  it('should handle primitives', () => {
    expect(converter.convert('text')).toBe('text');
    expect(converter.convert(42)).toBe('42');
    expect(converter.convert(null)).toBe('`null`');
  });
});

describe('YAMLConverter', () => {
  let converter: YAMLConverter;

  beforeEach(() => {
    converter = new YAMLConverter();
  });

  it('should convert object to YAML code block', () => {
    const data = {
      user: {
        name: 'Alice',
        age: 30,
      },
    };
    const result = converter.convert(data);
    expect(result).toMatch(/^```yaml\n/);
    expect(result).toMatch(/\n```$/);
    expect(result).toContain('user:');
    expect(result).toContain('name: Alice');
    expect(result).toContain('age: 30');
  });

  it('should handle deeply nested objects', () => {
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
    const result = converter.convert(data);
    expect(result).toContain('```yaml');
    expect(result).toContain('value: deep');
  });

  it('should handle arrays', () => {
    const data = { items: [1, 2, 3] };
    const result = converter.convert(data);
    expect(result).toContain('items:');
  });

  it('should handle null and boolean values', () => {
    const data = { nil: null, flag: true };
    const result = converter.convert(data);
    expect(result).toContain('nil: null');
    expect(result).toContain('flag: true');
  });
});

describe('HeadersConverter', () => {
  let converter: HeadersConverter;

  beforeEach(() => {
    converter = new HeadersConverter();
  });

  it('should convert object to headers', () => {
    const data = {
      project: {
        name: 'llm-md',
        version: '1.0.0',
      },
      author: {
        name: 'Dev Team',
      },
    };
    const result = converter.convert(data);
    expect(result).toContain('## project');
    expect(result).toContain('- **name**: llm-md');
    expect(result).toContain('- **version**: 1.0.0');
    expect(result).toContain('## author');
    expect(result).toContain('- **name**: Dev Team');
  });

  it('should handle arrays', () => {
    const data = { items: [1, 2, 3] };
    const result = converter.convert(data);
    expect(result).toContain('## items');
    expect(result).toContain('`[1,2,3]`');
  });

  it('should handle arrays of objects', () => {
    const data = {
      users: [
        { name: 'Alice', age: 30 },
        { name: 'Bob', age: 25 },
      ],
    };
    const result = converter.convert(data);
    expect(result).toContain('## users');
    expect(result).toContain('- **name**: Alice');
    expect(result).toContain('- **age**: 30');
    expect(result).toContain('- **name**: Bob');
  });

  it('should handle null values', () => {
    const data = { value: null };
    const result = converter.convert(data);
    expect(result).toContain('`null`');
  });

  it('should limit header levels to h6', () => {
    const data = { key: 'value' };
    const result = converter.convert(data);
    // Should start at h2 (##)
    expect(result).toMatch(/^##\s/);
  });
});

describe('ListConverter', () => {
  let converter: ListConverter;

  beforeEach(() => {
    converter = new ListConverter();
  });

  it('should convert mixed array to numbered list', () => {
    const data = [1, 'text', true, null];
    const result = converter.convert(data);
    expect(result).toContain('1. `1`');
    expect(result).toContain('2. `"text"`');
    expect(result).toContain('3. `true`');
    expect(result).toContain('4. `null`');
  });

  it('should handle empty array', () => {
    const result = converter.convert([]);
    expect(result).toBe('');
  });

  it('should handle objects', () => {
    const data = [{ key: 'value' }, { foo: 'bar' }];
    const result = converter.convert(data);
    expect(result).toContain('1. `{"key":"value"}`');
    expect(result).toContain('2. `{"foo":"bar"}`');
  });

  it('should handle nested arrays', () => {
    const data = [[1, 2], [3, 4]];
    const result = converter.convert(data);
    expect(result).toContain('1. `[1,2]`');
    expect(result).toContain('2. `[3,4]`');
  });

  it('should handle undefined', () => {
    const data = [undefined];
    const result = converter.convert(data);
    expect(result).toContain('`undefined`');
  });

  it('should handle non-array input', () => {
    const result = converter.convert('not an array');
    expect(result).toBe('not an array');
  });
});
