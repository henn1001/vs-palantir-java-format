import * as vscode from "vscode";
import { PalantirJavaFormatProvider } from "./formatter";

/**
 * Activate the extension
 */
export function activate(context: vscode.ExtensionContext) {
  console.log("Palantir Java Format extension is now active");

  // Check if the extension is enabled
  const config = vscode.workspace.getConfiguration("palantirJavaFormat");
  const enabled = config.get<boolean>("enabled", true);

  if (!enabled) {
    console.log("Palantir Java Format is disabled in settings");
    return;
  }

  // Create the formatter provider with extension context
  const formatter = new PalantirJavaFormatProvider(context);

  // Register document formatting provider for Java files
  const documentFormattingProvider = vscode.languages.registerDocumentFormattingEditProvider(
    { scheme: "file", language: "java" },
    formatter
  );

  // Register range formatting provider for Java files
  const rangeFormattingProvider = vscode.languages.registerDocumentRangeFormattingEditProvider(
    { scheme: "file", language: "java" },
    formatter
  );

  // Add to subscriptions for proper cleanup
  context.subscriptions.push(documentFormattingProvider);
  context.subscriptions.push(rangeFormattingProvider);

  console.log("Palantir Java Format providers registered");
}

/**
 * Deactivate the extension
 */
export function deactivate() {
  console.log("Palantir Java Format extension is now deactivated");
}
