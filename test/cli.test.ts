/**
 * CLI integration tests
 */

import { execSync, spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const CLI_PATH = path.join(__dirname, '..', 'dist', 'cli.js');
const TEMP_DIR = path.join(__dirname, 'temp');

// Ensure temp directory exists
beforeAll(() => {
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }
});

// Clean up temp directory after tests
afterAll(() => {
  if (fs.existsSync(TEMP_DIR)) {
    fs.rmSync(TEMP_DIR, { recursive: true });
  }
});

describe('CLI', () => {
  describe('Help and Version', () => {
    it('should show help with --help flag', () => {
      const output = execSync(`node ${CLI_PATH} --help`, { encoding: 'utf-8' });
      expect(output).toContain('llm-md');
      expect(output).toContain('Usage:');
      expect(output).toContain('Options:');
      expect(output).toContain('Examples:');
    });

    it('should show help with -h flag', () => {
      const output = execSync(`node ${CLI_PATH} -h`, { encoding: 'utf-8' });
      expect(output).toContain('Usage:');
    });

    it('should show version with --version flag', () => {
      const output = execSync(`node ${CLI_PATH} --version`, { encoding: 'utf-8' });
      expect(output.trim()).toMatch(/^\d+\.\d+\.\d+/);
    });

    it('should show version with -v flag', () => {
      const output = execSync(`node ${CLI_PATH} -v`, { encoding: 'utf-8' });
      expect(output.trim()).toMatch(/^\d+\.\d+\.\d+/);
    });
  });

  describe('File Input', () => {
    const testFile = path.join(TEMP_DIR, 'test-input.json');

    beforeEach(() => {
      const testData = { name: 'Test', value: 42 };
      fs.writeFileSync(testFile, JSON.stringify(testData));
    });

    it('should read from file and output to stdout', () => {
      const output = execSync(`node ${CLI_PATH} ${testFile}`, { encoding: 'utf-8' });
      expect(output).toContain('name');
      expect(output).toContain('Test');
      expect(output).toContain('value');
      expect(output).toContain('42');
    });

    it('should write to file with -o flag', () => {
      const outputFile = path.join(TEMP_DIR, 'test-output.md');
      execSync(`node ${CLI_PATH} ${testFile} -o ${outputFile}`);

      expect(fs.existsSync(outputFile)).toBe(true);
      const content = fs.readFileSync(outputFile, 'utf-8');
      expect(content).toContain('name');
      expect(content).toContain('Test');
    });

    it('should write to file with --output flag', () => {
      const outputFile = path.join(TEMP_DIR, 'test-output2.md');
      execSync(`node ${CLI_PATH} ${testFile} --output ${outputFile}`);

      expect(fs.existsSync(outputFile)).toBe(true);
      const content = fs.readFileSync(outputFile, 'utf-8');
      expect(content).toContain('value');
    });

    it('should handle non-existent file', () => {
      expect(() => {
        execSync(`node ${CLI_PATH} non-existent.json`, { encoding: 'utf-8', stdio: 'pipe' });
      }).toThrow();
    });
  });

  describe('Stdin Input', () => {
    it('should read JSON from stdin', (done) => {
      const testData = { foo: 'bar', num: 123 };
      const cli = spawn('node', [CLI_PATH]);

      let output = '';
      cli.stdout.on('data', (data) => {
        output += data.toString();
      });

      cli.on('close', (code) => {
        expect(code).toBe(0);
        expect(output).toContain('foo');
        expect(output).toContain('bar');
        expect(output).toContain('num');
        expect(output).toContain('123');
        done();
      });

      cli.stdin.write(JSON.stringify(testData));
      cli.stdin.end();
    });

    it('should handle invalid JSON from stdin', (done) => {
      const cli = spawn('node', [CLI_PATH]);

      let errorOutput = '';
      cli.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      cli.on('close', (code) => {
        expect(code).toBe(1);
        expect(errorOutput).toContain('Invalid JSON');
        done();
      });

      cli.stdin.write('{ invalid json }');
      cli.stdin.end();
    });

    it('should pipe to output file', (done) => {
      const testData = { message: 'hello world' };
      const outputFile = path.join(TEMP_DIR, 'piped-output.md');
      const cli = spawn('node', [CLI_PATH, '-o', outputFile]);

      cli.on('close', (code) => {
        expect(code).toBe(0);
        expect(fs.existsSync(outputFile)).toBe(true);
        const content = fs.readFileSync(outputFile, 'utf-8');
        expect(content).toContain('message');
        expect(content).toContain('hello world');
        done();
      });

      cli.stdin.write(JSON.stringify(testData));
      cli.stdin.end();
    });
  });

  describe('Options', () => {
    const testFile = path.join(TEMP_DIR, 'options-test.json');

    beforeEach(() => {
      const testData = {
        items: [
          { id: 1, name: 'Item 1' },
          { id: 2, name: 'Item 2' }
        ]
      };
      fs.writeFileSync(testFile, JSON.stringify(testData));
    });

    it('should use verbose mode with --verbose flag', () => {
      const output = execSync(`node ${CLI_PATH} ${testFile} --verbose`, { encoding: 'utf-8' });
      expect(output).toContain('Conversion Metadata');
      expect(output).toContain('Strategy:');
      expect(output).toContain('Confidence:');
      expect(output).toContain('Depth:');
      expect(output).toContain('Tokens:');
    });

    it('should force table strategy with --strategy flag', () => {
      const output = execSync(`node ${CLI_PATH} ${testFile} --strategy table --verbose`, { encoding: 'utf-8' });
      expect(output).toContain('Strategy: table');
      // Note: The actual table output depends on the converter implementation
      // Just verify the strategy was applied
    });

    it('should force key-value strategy', () => {
      const output = execSync(`node ${CLI_PATH} ${testFile} --strategy key-value`, { encoding: 'utf-8' });
      expect(output).toContain('-'); // Key-value uses hyphens
    });

    it('should accept max-depth option', () => {
      const output = execSync(`node ${CLI_PATH} ${testFile} --max-depth 5`, { encoding: 'utf-8' });
      expect(output).toBeTruthy();
    });

    it('should reject invalid strategy', () => {
      expect(() => {
        execSync(`node ${CLI_PATH} ${testFile} --strategy invalid`, { encoding: 'utf-8', stdio: 'pipe' });
      }).toThrow();
    });

    it('should reject invalid max-depth', () => {
      expect(() => {
        execSync(`node ${CLI_PATH} ${testFile} --max-depth abc`, { encoding: 'utf-8', stdio: 'pipe' });
      }).toThrow();
    });
  });

  describe('Complex Data', () => {
    it('should handle array of objects (table strategy)', (done) => {
      const testData = [
        { name: 'Alice', age: 30, city: 'NYC' },
        { name: 'Bob', age: 25, city: 'LA' },
        { name: 'Charlie', age: 35, city: 'SF' }
      ];

      const cli = spawn('node', [CLI_PATH]);

      let output = '';
      cli.stdout.on('data', (data) => {
        output += data.toString();
      });

      cli.on('close', (code) => {
        expect(code).toBe(0);
        expect(output).toContain('name');
        expect(output).toContain('Alice');
        expect(output).toContain('Bob');
        done();
      });

      cli.stdin.write(JSON.stringify(testData));
      cli.stdin.end();
    });

    it('should handle deeply nested objects', (done) => {
      const testData = {
        level1: {
          level2: {
            level3: {
              level4: {
                deep: 'value'
              }
            }
          }
        }
      };

      const cli = spawn('node', [CLI_PATH]);

      let output = '';
      cli.stdout.on('data', (data) => {
        output += data.toString();
      });

      cli.on('close', (code) => {
        expect(code).toBe(0);
        expect(output).toContain('deep');
        expect(output).toContain('value');
        done();
      });

      cli.stdin.write(JSON.stringify(testData));
      cli.stdin.end();
    });

    it('should handle mixed-type arrays', (done) => {
      const testData = [1, 'string', true, null, { key: 'value' }];

      const cli = spawn('node', [CLI_PATH]);

      let output = '';
      cli.stdout.on('data', (data) => {
        output += data.toString();
      });

      cli.on('close', (code) => {
        expect(code).toBe(0);
        expect(output).toBeTruthy();
        done();
      });

      cli.stdin.write(JSON.stringify(testData));
      cli.stdin.end();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty object', (done) => {
      const cli = spawn('node', [CLI_PATH]);

      let output = '';
      cli.stdout.on('data', (data) => {
        output += data.toString();
      });

      cli.on('close', (code) => {
        expect(code).toBe(0);
        done();
      });

      cli.stdin.write('{}');
      cli.stdin.end();
    });

    it('should handle empty array', (done) => {
      const cli = spawn('node', [CLI_PATH]);

      let output = '';
      cli.stdout.on('data', (data) => {
        output += data.toString();
      });

      cli.on('close', (code) => {
        expect(code).toBe(0);
        done();
      });

      cli.stdin.write('[]');
      cli.stdin.end();
    });

    it('should handle null', (done) => {
      const cli = spawn('node', [CLI_PATH]);

      let output = '';
      cli.stdout.on('data', (data) => {
        output += data.toString();
      });

      cli.on('close', (code) => {
        expect(code).toBe(0);
        done();
      });

      cli.stdin.write('null');
      cli.stdin.end();
    });

    it('should handle primitive values', (done) => {
      const cli = spawn('node', [CLI_PATH]);

      let output = '';
      cli.stdout.on('data', (data) => {
        output += data.toString();
      });

      cli.on('close', (code) => {
        expect(code).toBe(0);
        expect(output).toContain('42');
        done();
      });

      cli.stdin.write('42');
      cli.stdin.end();
    });
  });
});
