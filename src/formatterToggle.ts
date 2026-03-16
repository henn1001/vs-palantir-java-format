/**
 * Handles parsing and processing of formatter:off/on toggle comments
 * Inspired by spotless implementation
 */

export class FormatterToggle {
  private static readonly DEFAULT_TOGGLE_OFF = "@formatter:off";
  private static readonly DEFAULT_TOGGLE_ON = "@formatter:on";
  
  /**
   * Parses Java code and splits it into format-able and non-format-able sections
   */
  public static parseCodeWithToggles(code: string): { 
    sections: Array<{ 
      content: string; 
      shouldFormat: boolean; 
      startLine: number; 
      endLine: number; 
    }>;
    hasToggles: boolean;
  } {
    const lines = code.split("\n");
    const sections: Array<{ 
      content: string; 
      shouldFormat: boolean; 
      startLine: number; 
      endLine: number; 
    }> = [];
    
    let currentSection: { 
      content: string; 
      shouldFormat: boolean; 
      startLine: number; 
      endLine: number; 
    } | null = null;
    
    let hasToggles = false;
    
    for (let lineNumber = 0; lineNumber < lines.length; lineNumber++) {
      const line = lines[lineNumber];
      const trimmedLine = line.trim();
      
      // Check for toggle off comment
      if (trimmedLine.includes(this.DEFAULT_TOGGLE_OFF)) {
        hasToggles = true;

        // Save current section (if exists) up to the line before this toggle
        if (currentSection) {
          currentSection.endLine = lineNumber - 1;
          currentSection.content = this.getLinesContent(lines, currentSection.startLine, currentSection.endLine);
          sections.push(currentSection);
        }

        // Start new section that should NOT be formatted
        // Treat the entire line (including any code before the toggle) as the boundary
        currentSection = {
          content: line,
          shouldFormat: false,
          startLine: lineNumber,
          endLine: lineNumber
        };
      }
      // Check for toggle on comment
      else if (trimmedLine.includes(this.DEFAULT_TOGGLE_ON)) {
        hasToggles = true;

        // Save current toggle-off section (includes the @formatter:on line)
        if (currentSection) {
          currentSection.endLine = lineNumber;
          currentSection.content = this.getLinesContent(lines, currentSection.startLine, currentSection.endLine);
          sections.push(currentSection);
        }

        // Start new section that SHOULD be formatted (start after @formatter:on line)
        currentSection = {
          content: "",
          shouldFormat: true,
          startLine: lineNumber + 1,
          endLine: lineNumber + 1
        };
      }
      // Regular line processing
      else {
        if (!currentSection) {
          // Start initial section (should be formatted by default)
          currentSection = {
            content: "",
            shouldFormat: true,
            startLine: lineNumber,
            endLine: lineNumber
          };
        } else {
          currentSection.endLine = lineNumber;
        }
      }
    }
    
    // Save the last section if it exists
    if (currentSection) {
      currentSection.endLine = lines.length - 1;
      currentSection.content = this.getLinesContent(lines, currentSection.startLine, currentSection.endLine);
      sections.push(currentSection);
    }
    
    return { sections, hasToggles };
  }
  
  /**
   * Helper method to get content for a range of lines
   */
  private static getLinesContent(lines: string[], startLine: number, endLine: number): string {
    let content = "";
    for (let i = startLine; i <= endLine; i++) {
      if (i < lines.length) {
        content += lines[i];
        if (i < lines.length - 1) {
          content += "\n";
        }
      }
    }
    return content;
  }
  
  /**
   * Reconstructs the final formatted code from sections
   */
  public static reconstructCode(
    sections: Array<{ 
      content: string; 
      shouldFormat: boolean; 
      startLine: number; 
      endLine: number; 
    }>,
    formattedSections: string[]
  ): string {
    let result = "";
    let formattedIndex = 0;
    
    for (const section of sections) {
      if (section.shouldFormat) {
        // Use the formatted version
        if (formattedIndex < formattedSections.length) {
          result += formattedSections[formattedIndex];
          formattedIndex++;
        } else {
          // Fallback to original if no formatted version available
          result += section.content;
        }
      } else {
        // Keep the original content (toggle-off sections)
        result += section.content;
      }
    }
    
    return result;
  }
  
  /**
   * Extracts only the format-able sections for processing
   */
  public static extractFormatableSections(sections: Array<{
    content: string;
    shouldFormat: boolean;
    startLine: number;
    endLine: number;
  }>): string[] {
    return sections
      .filter(section => section.shouldFormat)
      .map(section => section.content);
  }

  /**
   * Merges formatted sections with original non-formattable sections
   *
   * Strategy:
   * - For sections that should be formatted: use content from formattedSections
   * - For sections that should NOT be formatted: use content from originalSections
   *
   * This assumes both originalSections and formattedSections have the same structure
   * (same number of sections, same shouldFormat flags)
   */
  public static mergeFormattedSections(
    originalSections: Array<{
      content: string;
      shouldFormat: boolean;
      startLine: number;
      endLine: number;
    }>,
    formattedSections: Array<{
      content: string;
      shouldFormat: boolean;
      startLine: number;
      endLine: number;
    }>
  ): string {
    let result = "";

    // Both arrays should have the same structure
    const minLength = Math.min(originalSections.length, formattedSections.length);

    for (let i = 0; i < minLength; i++) {
      const originalSection = originalSections[i];
      const formattedSection = formattedSections[i];

      if (originalSection.shouldFormat) {
        // Use the formatted version
        result += formattedSection.content;
      } else {
        // Use the original version (preserve toggle-off sections)
        result += originalSection.content;
      }
    }

    return result;
  }
}