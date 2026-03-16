/**
 * Unit tests for FormatterToggle functionality using Jest
 */

import { FormatterToggle } from '../src/formatterToggle';

describe('FormatterToggle', () => {
  
  describe('parseCodeWithToggles', () => {
    
    it('should handle code with no toggles', () => {
      const code = `
public class NoToggles {
    public void method() {
        String x = "test";
    }
}`;
      
      const result = FormatterToggle.parseCodeWithToggles(code);
      
      expect(result.hasToggles).toBe(false);
      expect(result.sections.length).toBe(1);
      expect(result.sections[0].shouldFormat).toBe(true);
    });

    it('should handle code with formatter:off only', () => {
      const code = `
public class OnlyOff {
    public void method1() {
        String x = "test";
    }
    
    // @formatter:off
    public void method2() {
        String x = "test";
    }
}`;

      const result = FormatterToggle.parseCodeWithToggles(code);

      expect(result.hasToggles).toBe(true);
      expect(result.sections.length).toBe(2);
      expect(result.sections[0].shouldFormat).toBe(true);
      expect(result.sections[1].shouldFormat).toBe(false);
    });

    it('should handle code with formatter:on only', () => {
      const code = `
public class OnlyOn {
    // @formatter:on
    public void method() {
        String x = "test";
    }
}`;

      const result = FormatterToggle.parseCodeWithToggles(code);

      expect(result.hasToggles).toBe(true);
      expect(result.sections.length).toBe(2);
      expect(result.sections[0].shouldFormat).toBe(true);
      expect(result.sections[1].shouldFormat).toBe(true);
    });

    it('should handle multiple consecutive toggle sections', () => {
      const code = `
public class MultipleOff {
    public void method1() {
        String x = "test";
    }
    
    // @formatter:off
    public void method2() {
        String x = "test";
    }
    // @formatter:on
    
    // @formatter:off
    public void method3() {
        String x = "test";
    }
    // @formatter:on
}`;

      const result = FormatterToggle.parseCodeWithToggles(code);

      expect(result.hasToggles).toBe(true);
      expect(result.sections.length).toBe(5);
      expect(result.sections[0].shouldFormat).toBe(true);
      expect(result.sections[1].shouldFormat).toBe(false);
      expect(result.sections[2].shouldFormat).toBe(true);
      expect(result.sections[3].shouldFormat).toBe(false);
      expect(result.sections[4].shouldFormat).toBe(true);
    });

    it('should handle empty code', () => {
      const code = '';
      
      const result = FormatterToggle.parseCodeWithToggles(code);

      expect(result.hasToggles).toBe(false);
      expect(result.sections.length).toBe(1);
      expect(result.sections[0].shouldFormat).toBe(true);
    });

    it('should not duplicate @formatter:on lines', () => {
      const code = `
public class Test {
    // @formatter:off
    public void method() {
        String x = "test";
    }
    // @formatter:on
}`;

      const result = FormatterToggle.parseCodeWithToggles(code);
      const reconstructed = FormatterToggle.reconstructCode(
        result.sections,
        result.sections.filter(s => s.shouldFormat).map(s => s.content)
      );

      const formatterOnCount = (reconstructed.match(/\/\/ @formatter:on/g) || []).length;
      expect(formatterOnCount).toBe(1);
    });

    it('should preserve exact content in toggle-off sections', () => {
      const code = `
public class Test {
    // @formatter:off
    public void method() {
        String x = "exact formatting";
    }
    // @formatter:on
}`;

      const result = FormatterToggle.parseCodeWithToggles(code);
      const toggleOffSection = result.sections.find(s => !s.shouldFormat);

      expect(toggleOffSection).toBeDefined();
      expect(toggleOffSection?.content).toContain('exact formatting');
      expect(toggleOffSection?.content).toContain('@formatter:off');
      expect(toggleOffSection?.content).toContain('@formatter:on');
    });

    it('should not add extra whitespace at end', () => {
      const code = `
public class Test {
    public void method() {
        String x = "test";
    }
}`;

      const result = FormatterToggle.parseCodeWithToggles(code);
      const reconstructed = FormatterToggle.reconstructCode(
        result.sections,
        result.sections.filter(s => s.shouldFormat).map(s => s.content)
      );

      expect(reconstructed.trimEnd()).toBe(reconstructed);
    });

  });

  describe('extractFormatableSections', () => {
    
    it('should extract only formatable sections', () => {
      const code = `
public class Test {
    // Normal code
    public void method1() {
        String x = "test";
    }
    
    // @formatter:off
    public void method2() {
        String x = "test";
    }
    // @formatter:on
    
    // More normal code
    public void method3() {
        String x = "test";
    }
}`;

      const { sections } = FormatterToggle.parseCodeWithToggles(code);
      const formatableSections = FormatterToggle.extractFormatableSections(sections);

      expect(formatableSections.length).toBe(2);
      expect(formatableSections[0]).toContain('Normal code');
      expect(formatableSections[1]).toContain('More normal code');
    });

    it('should handle @formatter:off without @formatter:on', () => {
      const code = `
public class Test {
    // @formatter:off
    public void method() {
        String x = "test";
    }
    // No @formatter:on - rest of file should not be formatted
}`;

      const { sections } = FormatterToggle.parseCodeWithToggles(code);
      const formatableSections = FormatterToggle.extractFormatableSections(sections);

      // When there's @formatter:off without @formatter:on:
      // - Section before @formatter:off should be formatable
      // - Toggle-off section should not be formatable  
      // - Closing brace after toggle-off should be formatable
      expect(formatableSections.length).toBe(2);
      expect(formatableSections[0]).toContain('public class Test');
      expect(formatableSections[1]).toBe('}');
    });

  });

  describe('reconstructCode', () => {
    
    it('should reconstruct code with formatted and unformatted sections', () => {
      const code = `
public class Test {
    // Normal code
    public void method1() {
        String x = "test";
    }
    
    // @formatter:off
    public void method2() {
        String x = "test";
    }
    // @formatter:on
    
    // More normal code
    public void method3() {
        String x = "test";
    }
}`;

      const { sections } = FormatterToggle.parseCodeWithToggles(code);
      const formatableSections = FormatterToggle.extractFormatableSections(sections);

      // Mock formatted versions
      const mockFormatted = formatableSections.map(s => s.replace(/^\s*/gm, '    '));

      const reconstructed = FormatterToggle.reconstructCode(sections, mockFormatted);

      expect(reconstructed).toContain('Normal code');
      expect(reconstructed).toContain('More normal code');
      expect(reconstructed).toContain('@formatter:off');
      expect(reconstructed).toContain('@formatter:on');
    });

    it('should handle case where formatted sections are shorter than expected', () => {
      const code = `
public class Test {
    public void method() {
        String x = "test";
    }
}`;

      const { sections } = FormatterToggle.parseCodeWithToggles(code);
      const formatableSections = FormatterToggle.extractFormatableSections(sections);

      // Provide fewer formatted sections than expected
      const mockFormatted = formatableSections.slice(0, 0); // Empty array

      const reconstructed = FormatterToggle.reconstructCode(sections, mockFormatted);

      // Should fall back to original content
      expect(reconstructed).toBe(code);
    });

  });

  describe('getLinesContent', () => {
    
    it('should correctly extract line content', () => {
      const lines = [
        'line1',
        'line2',
        'line3'
      ];

      const content = FormatterToggle['getLinesContent'](lines, 0, 2);
      expect(content).toBe('line1\nline2\nline3');
    });

    it('should handle single line', () => {
      const lines = ['single line'];

      const content = FormatterToggle['getLinesContent'](lines, 0, 0);
      expect(content).toBe('single line');
    });

    it('should handle empty range', () => {
      const lines = ['line1', 'line2'];

      const content = FormatterToggle['getLinesContent'](lines, 1, 0);
      expect(content).toBe('');
    });

  });

});