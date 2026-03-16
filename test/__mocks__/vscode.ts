// Mock vscode module for testing

export class Position {
  constructor(public line: number, public character: number) {}
}

export class Range {
  constructor(public start: Position, public end: Position) {}
}

export class TextEdit {
  static replace(range: Range, newText: string): TextEdit {
    const edit = new TextEdit(range, newText);
    return edit;
  }

  constructor(public range: Range, public newText: string) {}
}

export namespace window {
  export function showErrorMessage(message: string): void {
    console.error('VSCode Error:', message);
  }
}

export namespace workspace {
  export function getConfiguration(section: string): any {
    return {
      get: (key: string, defaultValue?: any) => {
        // Return default values for our tests
        if (key === 'formatterTogglesEnabled') return true;
        if (key === 'path') return '';
        return defaultValue;
      }
    };
  }
}

export interface ExtensionContext {
  extensionPath: string;
}

export interface TextDocument {
  getText(range?: Range): string;
  positionAt(offset: number): Position;
  lineCount: number;
}

export interface FormattingOptions {
  tabSize: number;
  insertSpaces: boolean;
}

export interface CancellationToken {
  isCancellationRequested: boolean;
  onCancellationRequested: any;
}

export interface DocumentFormattingEditProvider {
  provideDocumentFormattingEdits(
    document: TextDocument,
    options: FormattingOptions,
    token: CancellationToken
  ): Promise<TextEdit[]>;
}

export interface DocumentRangeFormattingEditProvider {
  provideDocumentRangeFormattingEdits(
    document: TextDocument,
    range: Range,
    options: FormattingOptions,
    token: CancellationToken
  ): Promise<TextEdit[]>;
}
