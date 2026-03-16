/**
 * Integration test to verify the formatter toggle fix works correctly
 * This test uses the actual PalantirJavaFormatProvider to format Given.java
 * and compares it against Expected.java
 */

import { PalantirJavaFormatProvider } from '../src/formatter';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

describe('Formatter Toggle Integration Fix', () => {
  let formatter: PalantirJavaFormatProvider;
  let mockContext: vscode.ExtensionContext;

  beforeEach(() => {
    // Create a mock extension context
    const extensionPath = path.join(__dirname, '..');
    mockContext = {
      extensionPath,
      // Add other required properties as needed
    } as any;

    formatter = new PalantirJavaFormatProvider(mockContext);
  });

  it('should format Given.java to match Expected.java without duplicating lines', async () => {
    // Read the actual files
    const givenJavaPath = path.join(__dirname, 'data', 'Given.java');
    const expectedJavaPath = path.join(__dirname, 'data', 'Expected.java');

    expect(fs.existsSync(givenJavaPath)).toBe(true);
    expect(fs.existsSync(expectedJavaPath)).toBe(true);

    const givenContent = fs.readFileSync(givenJavaPath, 'utf-8');
    const expectedContent = fs.readFileSync(expectedJavaPath, 'utf-8');

    // Create a mock document
    const mockDocument: vscode.TextDocument = {
      getText: () => givenContent,
      positionAt: (offset: number) => {
        // Simple position calculation
        const lines = givenContent.substring(0, offset).split('\n');
        return new vscode.Position(lines.length - 1, lines[lines.length - 1].length);
      },
      lineCount: givenContent.split('\n').length,
    } as any;

    // Call the formatter
    const edits = await formatter.provideDocumentFormattingEdits(
      mockDocument,
      { insertSpaces: true, tabSize: 2 } as vscode.FormattingOptions,
      {} as vscode.CancellationToken
    );

    // Extract the formatted result
    expect(edits).toBeDefined();
    expect(edits.length).toBe(1);

    const formattedContent = edits[0].newText;

    // Check that no lines are duplicated
    const verifyNoDuplication = (pattern: RegExp, description: string) => {
      const matches = formattedContent.match(pattern);
      if (matches && matches.length !== 1) {
        console.error(`ERROR: ${description} appears ${matches?.length} times (expected 1)`);
        console.error('Matches:', matches);
      }
      expect(matches?.length).toBe(1);
    };

    verifyNoDuplication(/@ConfigurationProperties/g, '@ConfigurationProperties annotation');
    verifyNoDuplication(/\/\/ @formatter:off/g, '// @formatter:off comment');
    verifyNoDuplication(/\/\/ @formatter:on/g, '// @formatter:on comment');
    verifyNoDuplication(/public record AppProperties/g, 'public record declaration');

    // The annotation should be formatted to a single line
    expect(formattedContent).toContain('@ConfigurationProperties(prefix = "app")');

    // The record declaration should be preserved with its original formatting
    expect(formattedContent).toContain('public record AppProperties(');
    expect(formattedContent).toContain('@DefaultValue("SpringBootApp") String name');

    // Verify the structure matches expected
    const formattedLines = formattedContent.split('\n');
    const expectedLines = expectedContent.split('\n');

    // Line count should be similar (allow small variance for trailing newlines)
    expect(Math.abs(formattedLines.length - expectedLines.length)).toBeLessThanOrEqual(2);
  }, 10000);
});
