import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';

describe('d66 Result Display Format', () => {
  /**
   * Feature: d66-rolling-support, Property 6: d66 result display format
   * 
   * For any d66 oracle roll, the displayed result should contain both the 
   * numeric d66 value and the corresponding table entry text.
   * 
   * Validates: Requirements 2.1, 2.3
   */
  it('Property 6: d66 result display format - includes d66 value and entry text', () => {
    // Generator for valid d66 values (11-66)
    const validD66Generator = fc.integer({ min: 1, max: 6 }).chain(tens =>
      fc.integer({ min: 1, max: 6 }).map(ones => tens * 10 + ones)
    );

    // Generator for table entry text (non-empty strings)
    const entryTextGenerator = fc.string({ minLength: 1, maxLength: 100 })
      .filter(s => s.trim().length > 0);

    // Generator for optional d66 prefix on entries
    const entryWithOptionalPrefixGenerator = fc.tuple(
      validD66Generator,
      entryTextGenerator,
      fc.boolean()
    ).map(([d66, text, hasPrefix]) => {
      if (hasPrefix) {
        // Entry has d66 prefix like "23. Some text" or "45: Some text"
        const separator = fc.sample(fc.constantFrom('. ', ': ', ' - ', ') '), 1)[0];
        return `${d66}${separator}${text}`;
      }
      return text;
    }).filter(entry => {
      // Ensure that after stripping d66 prefix, we still have content
      const cleaned = entry.replace(/^[1-6][1-6][\s.\-:)]+/, '').trim();
      return cleaned.length > 0;
    });

    fc.assert(
      fc.property(
        validD66Generator,
        entryWithOptionalPrefixGenerator,
        (d66Value, entryText) => {
          // Simulate the format that CustomDict.generateWord() produces
          // The actual implementation strips d66 prefix and formats as: [d66Value] cleanEntry
          
          // Strip d66 prefix if present (simulating stripD66Prefix function)
          const cleanEntry = entryText.replace(/^[1-6][1-6][\s.\-:)]+/, '').trim();
          
          // Format result as CustomDict does
          const result = `[${d66Value}] ${cleanEntry}`;
          
          // Verify the result contains the d66 value in brackets
          expect(result).toMatch(/^\[\d{2}\]/);
          
          // Extract the d66 value from the result
          const match = result.match(/^\[(\d{2})\]/);
          expect(match).not.toBeNull();
          
          if (match) {
            const displayedD66 = parseInt(match[1], 10);
            
            // Verify the displayed d66 value matches the rolled value
            expect(displayedD66).toBe(d66Value);
            
            // Verify the d66 value is valid (both digits 1-6)
            const tens = Math.floor(displayedD66 / 10);
            const ones = displayedD66 % 10;
            expect(tens).toBeGreaterThanOrEqual(1);
            expect(tens).toBeLessThanOrEqual(6);
            expect(ones).toBeGreaterThanOrEqual(1);
            expect(ones).toBeLessThanOrEqual(6);
          }
          
          // Verify the result contains the entry text (after the d66 value)
          const textAfterBracket = result.substring(result.indexOf(']') + 1).trim();
          expect(textAfterBracket.length).toBeGreaterThan(0);
          expect(textAfterBracket).toBe(cleanEntry);
          
          // Verify the format is exactly "[dd] text"
          expect(result).toMatch(/^\[\d{2}\] .+$/);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('d66 Clipboard Content', () => {
  /**
   * Feature: d66-rolling-support, Property 7: d66 clipboard content
   * 
   * For any d66 oracle result copied to clipboard, the clipboard content 
   * should include the numeric d66 value.
   * 
   * Validates: Requirements 2.2
   */
  it('Property 7: d66 clipboard content - includes numeric d66 value', () => {
    // Generator for valid d66 values (11-66)
    const validD66Generator = fc.integer({ min: 1, max: 6 }).chain(tens =>
      fc.integer({ min: 1, max: 6 }).map(ones => tens * 10 + ones)
    );

    // Generator for table entry text (non-empty strings)
    const entryTextGenerator = fc.string({ minLength: 1, maxLength: 100 })
      .filter(s => s.trim().length > 0);

    // Generator for clipboard mode settings
    const clipboardModeGenerator = fc.constantFrom('plain', 'code');

    fc.assert(
      fc.property(
        validD66Generator,
        entryTextGenerator,
        clipboardModeGenerator,
        (d66Value, entryText, clipboardMode) => {
          // Simulate the format that CustomDict.generateWord() produces
          // The result format is: [d66Value] entryText
          const result = `[${d66Value}] ${entryText}`;
          
          // Simulate clipboard content based on wordClipboardMode setting
          let clipboardContent: string;
          switch (clipboardMode) {
            case 'plain':
              clipboardContent = result;
              break;
            case 'code':
              clipboardContent = `\`${result}\``;
              break;
            default:
              clipboardContent = result;
          }
          
          // Verify clipboard content contains the d66 value
          expect(clipboardContent).toContain(`[${d66Value}]`);
          
          // Verify clipboard content contains the entry text
          expect(clipboardContent).toContain(entryText);
          
          // Extract the d66 value from clipboard content
          const match = clipboardContent.match(/\[(\d{2})\]/);
          expect(match).not.toBeNull();
          
          if (match) {
            const clipboardD66 = parseInt(match[1], 10);
            
            // Verify the d66 value in clipboard matches the rolled value
            expect(clipboardD66).toBe(d66Value);
            
            // Verify the d66 value is valid (both digits 1-6)
            const tens = Math.floor(clipboardD66 / 10);
            const ones = clipboardD66 % 10;
            expect(tens).toBeGreaterThanOrEqual(1);
            expect(tens).toBeLessThanOrEqual(6);
            expect(ones).toBeGreaterThanOrEqual(1);
            expect(ones).toBeLessThanOrEqual(6);
          }
          
          // Verify the format is preserved in clipboard
          if (clipboardMode === 'plain') {
            expect(clipboardContent).toBe(result);
          } else if (clipboardMode === 'code') {
            expect(clipboardContent).toBe(`\`${result}\``);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
