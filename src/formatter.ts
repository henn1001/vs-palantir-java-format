import * as vscode from "vscode";
import { spawn } from "child_process";
import * as path from "path";
import { FormatterToggle } from "./formatterToggle";

export class PalantirJavaFormatProvider
  implements vscode.DocumentFormattingEditProvider, vscode.DocumentRangeFormattingEditProvider
{
  private extensionContext: vscode.ExtensionContext;
  private pjfPath: string | null = null;

  constructor(context: vscode.ExtensionContext) {
    this.extensionContext = context;
  }

  /**
   * Get the path to the pjf binary
   */
  private getPjfPath(): string {
    // If we already have a resolved path, return it
    if (this.pjfPath) {
      return this.pjfPath;
    }

    // Check if user has configured a custom path
    const config = vscode.workspace.getConfiguration("palantirJavaFormat");
    const customPath = config.get<string>("path", "");

    if (customPath) {
      this.pjfPath = customPath;
      return this.pjfPath;
    }

    // Try to use the bundled binary
    const bundledBinaryPath = path.join(
      this.extensionContext.extensionPath,
      "bin",
      "palantir-java-format-native.bin"
    );

    // Check if bundled binary exists
    try {
      const fs = require("fs");
      if (fs.existsSync(bundledBinaryPath)) {
        this.pjfPath = bundledBinaryPath;
        return this.pjfPath;
      }
    } catch (error) {
      console.log("Could not check for bundled binary:", error);
    }

    // Fall back to system PATH
    this.pjfPath = "pjf";
    return this.pjfPath;
  }

  /**
   * Format the entire document
   */
  public async provideDocumentFormattingEdits(
    document: vscode.TextDocument,
    options: vscode.FormattingOptions,
    token: vscode.CancellationToken
  ): Promise<vscode.TextEdit[]> {
    try {
      const text = document.getText();
      const formatted = await this.formatWithPjfAndToggles(text);

      const fullRange = new vscode.Range(document.positionAt(0), document.positionAt(text.length));

      return [vscode.TextEdit.replace(fullRange, formatted)];
    } catch (error) {
      this.handleError(error);
      return [];
    }
  }

  /**
   * Format a selection/range within the document
   */
  public async provideDocumentRangeFormattingEdits(
    document: vscode.TextDocument,
    range: vscode.Range,
    options: vscode.FormattingOptions,
    token: vscode.CancellationToken
  ): Promise<vscode.TextEdit[]> {
    try {
      const text = document.getText();

      // Convert VSCode range to line numbers (1-based for pjf)
      const startLine = range.start.line + 1;
      const endLine = range.end.line + 1;
      const lineRange = `${startLine}:${endLine}`;

      const formatted = await this.formatWithPjfAndToggles(text, lineRange);

      // pjf outputs the entire formatted file, so replace the whole document
      const fullRange = new vscode.Range(document.positionAt(0), document.positionAt(text.length));

      return [vscode.TextEdit.replace(fullRange, formatted)];
    } catch (error) {
      this.handleError(error);
      return [];
    }
  }

  /**
   * Format Java code using the pjf binary with formatter toggle support
   *
   * Strategy (inspired by Spotless <toggleOffOn>):
   * 1. Parse the original code to identify formattable vs non-formattable sections
   * 2. Format the ENTIRE code with pjf (so it always sees complete, valid Java)
   * 3. Parse the formatted result to identify the same sections
   * 4. Merge: use formatted sections where allowed, keep original where toggles say not to
   */
  private async formatWithPjfAndToggles(text: string, lines?: string): Promise<string> {
    // Check if formatter toggles are enabled in configuration
    const config = vscode.workspace.getConfiguration("palantirJavaFormat");
    const formatterTogglesEnabled = config.get<boolean>("formatterTogglesEnabled", true);

    if (!formatterTogglesEnabled) {
      // If toggles are disabled, use the original formatting method
      return this.formatWithPjf(text, lines);
    }

    // Parse the original code for formatter toggle comments
    const { sections: originalSections, hasToggles } = FormatterToggle.parseCodeWithToggles(text);

    // If no toggles found, use the original formatting method
    if (!hasToggles) {
      return this.formatWithPjf(text, lines);
    }

    // Format the ENTIRE code (so pjf always sees complete, valid Java)
    let fullyFormattedText: string;
    try {
      fullyFormattedText = await this.formatWithPjf(text, lines);
    } catch (error) {
      // If formatting fails, return original text
      console.log("Failed to format code:", error);
      return text;
    }

    // Parse the formatted code to identify sections
    const { sections: formattedSections } = FormatterToggle.parseCodeWithToggles(fullyFormattedText);

    // Merge: use formatted sections where allowed, original sections where toggles say not to
    return FormatterToggle.mergeFormattedSections(originalSections, formattedSections);
  }

  /**
   * Format Java code using the pjf binary
   */
  private formatWithPjf(text: string, lines?: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const args = ["--palantir"];

      if (lines) {
        args.push("--lines", lines);
      }

      args.push("-");

      const pjfPath = this.getPjfPath();
      const pjf = spawn(pjfPath, args);

      let stdout = "";
      let stderr = "";

      pjf.stdout.on("data", (data) => {
        stdout += data.toString();
      });

      pjf.stderr.on("data", (data) => {
        stderr += data.toString();
      });

      pjf.on("close", (code) => {
        if (code !== 0) {
          reject(new Error(stderr || `pjf exited with code ${code}`));
        } else {
          resolve(stdout);
        }
      });

      pjf.on("error", (err) => {
        reject(err);
      });

      pjf.stdin.write(text);
      pjf.stdin.end();
    });
  }

  /**
   * Handle formatting errors
   */
  private handleError(error: any): void {
    let message = "Failed to format Java file";

    if (error.code === "ENOENT") {
      const pjfPath = this.getPjfPath();
      if (pjfPath === "pjf") {
        message =
          "pjf binary not found. Please install palantir-java-format and ensure it is in your PATH, or configure a custom path in settings.";
      } else {
        message = `Configured pjf binary not found at: ${pjfPath}. Please check your palantirJavaFormat.path setting.`;
      }
    } else if (error.message) {
      message = `Formatting error: ${error.message}`;
    }

    vscode.window.showErrorMessage(message);
  }
}
