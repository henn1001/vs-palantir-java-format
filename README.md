# Palantir Java Format - VSCode Extension

A minimal VSCode extension that provides Java code formatting using the `pjf` (palantir-java-format) binary.

## Features

- Format entire Java documents
- Format selected Java code ranges
- Format on save (configurable via VSCode settings)
- Uses Palantir style formatting by default
- **Formatter Toggle Support**: Respects `@formatter:off` and `@formatter:on` comments to selectively disable formatting for specific code sections

## Prerequisites

This extension requires the `pjf` (palantir-java-format) binary to be installed and available in your system PATH.

To verify `pjf` is installed:
```bash
pjf --version
```

If not installed, visit: https://github.com/palantir/palantir-java-format

## Usage

### Format Document
1. Open a Java file
2. Right-click and select "Format Document" or use the keyboard shortcut:
   - Windows/Linux: `Shift + Alt + F`
   - macOS: `Shift + Option + F`

### Format Selection
1. Open a Java file
2. Select the code you want to format
3. Right-click and select "Format Selection" or use the keyboard shortcut:
   - Windows/Linux: `Ctrl + K Ctrl + F`
   - macOS: `Cmd + K Cmd + F`

### Format on Save
To enable automatic formatting when saving Java files, add this to your VSCode settings:

```json
{
  "[java]": {
    "editor.formatOnSave": true
  }
}
```

## Formatter Toggle Support

The extension now supports `@formatter:off` and `@formatter:on` comments, allowing you to selectively disable formatting for specific code sections. This is particularly useful when you want to preserve custom formatting for generated code, complex expressions, or specific formatting requirements.

### Usage

```java
public class Example {
    // This section will be formatted normally
    public void formattedMethod() {
        String code = "will be formatted according to Palantir style";
    }
    
    // @formatter:off
    // This section will NOT be formatted
    public void unformattedMethod() {
        String code = "will preserve original formatting";
        // You can have complex expressions that you want to keep as-is
        String complex = "select * from table where id = " + id + " and name = '" + name + "'";
    }
    // @formatter:on
    
    // Back to normal formatting
    public void anotherMethod() {
        String code = "formatted again";
    }
}
```

### Configuration

You can enable or disable this feature in your VSCode settings:

```json
{
  "palantirJavaFormat.formatterTogglesEnabled": true  // Default: true
}
```

When disabled, the extension will ignore `@formatter:off/on` comments and format the entire document.

## Extension Settings

This extension contributes the following settings:

- `palantirJavaFormat.enabled`: Enable/disable this extension (default: `true`)
- `palantirJavaFormat.formatterTogglesEnabled`: Enable/disable support for `@formatter:off` and `@formatter:on` toggle comments (default: `true`)

## Installing Locally

To install this extension to your local VSCode instance without publishing to the marketplace:

### Method 1: Install from VSIX (Recommended)

1. **Package the extension**:
   ```bash
   npm run package
   ```
   This compiles the TypeScript and creates a `.vsix` file (e.g., `palantir-java-format-0.0.1.vsix`)

2. **Install the VSIX in VSCode**:
   - Open VSCode
   - Go to Extensions view (`Ctrl+Shift+X` or `Cmd+Shift+X`)
   - Click the `...` menu at the top of the Extensions view
   - Select "Install from VSIX..."
   - Choose the `.vsix` file you created

   Or install via command line:
   ```bash
   code --install-extension palantir-java-format-0.0.1.vsix
   ```

4. **Reload VSCode** when prompted

### Method 2: Symlink to Extensions Folder

Alternatively, create a symlink to your extension directory:

**Linux/macOS:**
```bash
ln -s $(pwd) ~/.vscode/extensions/palantir-java-format
```

**Windows (Command Prompt as Administrator):**
```cmd
mklink /D "%USERPROFILE%\.vscode\extensions\palantir-java-format" "%CD%"
```

Then reload VSCode.

### Verifying Installation

After installation, verify the extension is active:
1. Open a Java file
2. Check the status bar for formatter info
3. Try formatting with `Shift+Alt+F` (or `Shift+Option+F` on macOS)

## Development

### Running the Extension
1. Open this project in VSCode
2. Press `F5` to start debugging
3. A new VSCode window will open with the extension loaded
4. Open a Java file and test formatting

### Building
```bash
npm run compile
```

### Watch Mode
```bash
npm run watch
```

### Running Tests

The extension includes comprehensive tests for the formatter toggle functionality:

```bash
# Run all tests
npm test

# Run integration tests only
npm run test:unit

# Run edge case tests only
npm run test:edge
```

Tests cover:
- Basic toggle parsing and section splitting
- Edge cases (no toggles, only off, only on, empty files)
- Integration with the formatting pipeline
- Configuration options

## License

MIT
