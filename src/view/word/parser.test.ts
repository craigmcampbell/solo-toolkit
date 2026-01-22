import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { isD66Filename, parseFileContent } from './parser';
import { DEFAULT_SETTINGS } from '../../settings';

describe('d66 Filename Detection', () => {
  /**
   * Feature: d66-rolling-support, Property 1: d66 filename detection
   * 
   * For any filename, if it contains "d66" (case-insensitive), then the parser 
   * should identify it as a d66 table; otherwise it should not.
   * 
   * Validates: Requirements 1.1
   */
  it('Property 1: d66 filename detection - correctly identifies d66 tables', () => {
    // Generator for filenames with "d66" in various positions and cases
    const d66FilenameGenerator = fc.tuple(
      fc.string({ minLength: 0, maxLength: 20 }),
      fc.constantFrom('d66', 'D66', 'D66', 'd66', 'dD66', 'Dd66'),
      fc.string({ minLength: 0, maxLength: 20 })
    ).map(([prefix, d66, suffix]) => prefix + d66 + suffix);

    // Generator for filenames without "d66"
    // We need to ensure these don't accidentally contain "d66" in any case
    const nonD66FilenameGenerator = fc.string().filter(filename => {
      return !/d66/i.test(filename);
    });

    // Test that filenames with "d66" are detected
    fc.assert(
      fc.property(d66FilenameGenerator, (filename) => {
        expect(isD66Filename(filename)).toBe(true);
      }),
      { numRuns: 100 }
    );

    // Test that filenames without "d66" are not detected
    fc.assert(
      fc.property(nonD66FilenameGenerator, (filename) => {
        expect(isD66Filename(filename)).toBe(false);
      }),
      { numRuns: 100 }
    );
  });
});

describe('d66 Table Validation', () => {
  /**
   * Feature: d66-rolling-support, Property 4: d66 table validation
   * 
   * For any table identified as d66, validation should pass if and only if 
   * the table contains exactly 36 entries.
   * 
   * Validates: Requirements 1.3, 1.4, 1.5
   */
  it('Property 4: d66 table validation - validates entry count correctly', () => {
    // Generator for table entries (simple non-empty strings)
    // Must not start with # (would be treated as header)
    const entryGenerator = fc.string({ minLength: 1, maxLength: 50 })
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && !trimmed.startsWith('#');
      });

    // Generator for section headers
    const _headerGenerator = fc.string({ minLength: 1, maxLength: 30 })
      .map(s => `# ${s.trim()}`);

    // Generator for blank lines (0-3 blank lines)
    const _blankLinesGenerator = fc.integer({ min: 0, max: 3 })
      .map(n => '\n'.repeat(n));

    // Generator for frontmatter
    const frontmatterGenerator = fc.record({
      hasTemplate: fc.boolean(),
      templateValue: fc.string({ minLength: 1, maxLength: 20 })
    }).map(({ hasTemplate, templateValue }) => {
      if (hasTemplate) {
        return `---\ntemplate: ${templateValue}\n---\n`;
      }
      return '';
    });

    // Test with exactly 36 entries (should be valid)
    fc.assert(
      fc.property(
        fc.array(entryGenerator, { minLength: 36, maxLength: 36 }),
        fc.integer({ min: 0, max: 3 }), // number of headers
        frontmatterGenerator,
        (entries, numHeaders, frontmatter) => {
          // Build content with entries, optional headers, and optional frontmatter
          let content = frontmatter;
          
          if (numHeaders > 0) {
            // Split entries into sections
            const entriesPerSection = Math.floor(entries.length / (numHeaders + 1));
            let entryIndex = 0;
            
            for (let i = 0; i < numHeaders; i++) {
              content += `# Section ${i}\n`;
              for (let j = 0; j < entriesPerSection && entryIndex < entries.length; j++) {
                content += entries[entryIndex] + '\n';
                entryIndex++;
              }
            }
            
            // Add remaining entries
            while (entryIndex < entries.length) {
              content += entries[entryIndex] + '\n';
              entryIndex++;
            }
          } else {
            content += entries.join('\n');
          }

          const result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');
          
          expect(result.d66Validation.isD66Table).toBe(true);
          expect(result.d66Validation.entryCount).toBe(36);
          expect(result.d66Validation.isValid).toBe(true);
          expect(result.d66Validation.errorMessage).toBeUndefined();
        }
      ),
      { numRuns: 100 }
    );

    // Test with fewer than 36 entries (should be invalid)
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 35 }),
        frontmatterGenerator,
        (entryCount, frontmatter) => {
          const entries = Array.from({ length: entryCount }, (_, i) => `Entry ${i + 1}`);
          const content = frontmatter + entries.join('\n');

          const result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');
          
          expect(result.d66Validation.isD66Table).toBe(true);
          expect(result.d66Validation.entryCount).toBe(entryCount);
          expect(result.d66Validation.isValid).toBe(false);
          expect(result.d66Validation.errorMessage).toBe(
            `d66 table requires exactly 36 entries, found ${entryCount}`
          );
        }
      ),
      { numRuns: 100 }
    );

    // Test with more than 36 entries (should be invalid)
    fc.assert(
      fc.property(
        fc.integer({ min: 37, max: 100 }),
        frontmatterGenerator,
        (entryCount, frontmatter) => {
          const entries = Array.from({ length: entryCount }, (_, i) => `Entry ${i + 1}`);
          const content = frontmatter + entries.join('\n');

          const result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');
          
          expect(result.d66Validation.isD66Table).toBe(true);
          expect(result.d66Validation.entryCount).toBe(entryCount);
          expect(result.d66Validation.isValid).toBe(false);
          expect(result.d66Validation.errorMessage).toBe(
            `d66 table requires exactly 36 entries, found ${entryCount}`
          );
        }
      ),
      { numRuns: 100 }
    );

    // Test that non-d66 files are not validated
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        (entryCount) => {
          const entries = Array.from({ length: entryCount }, (_, i) => `Entry ${i + 1}`);
          const content = entries.join('\n');

          const result = parseFileContent(content, DEFAULT_SETTINGS, 'regular-table.md');
          
          expect(result.d66Validation.isD66Table).toBe(false);
          expect(result.d66Validation.isValid).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('d66 Error Display', () => {
  /**
   * Feature: d66-rolling-support, Property 5: Invalid d66 table error display
   * 
   * For any invalid d66 table, attempting to roll should display an error message 
   * instead of a result.
   * 
   * Validates: Requirements 1.6
   */
  it('Property 5: Invalid d66 table error display - shows error instead of rolling', async () => {
    // We need to test that CustomDict.generateWord() returns the error message
    // when the d66 table is invalid. However, CustomDict requires a WordView
    // which requires the full Obsidian app context.
    
    // Instead, we'll test the property at the parser level and verify the error
    // message is properly set, which CustomDict then uses.
    
    // Generator for invalid entry counts (anything except 36)
    const invalidEntryCountGenerator = fc.integer({ min: 0, max: 100 })
      .filter(n => n !== 36);

    fc.assert(
      fc.property(
        invalidEntryCountGenerator,
        (entryCount) => {
          // Generate table content with invalid entry count
          const entries = Array.from({ length: entryCount }, (_, i) => `Entry ${i + 1}`);
          const content = entries.join('\n');

          // Parse as d66 table
          const result = parseFileContent(content, DEFAULT_SETTINGS, 'invalid-d66.md');
          
          // Verify it's identified as d66 table
          expect(result.d66Validation.isD66Table).toBe(true);
          
          // Verify validation failed
          expect(result.d66Validation.isValid).toBe(false);
          
          // Verify error message exists and contains the expected format
          expect(result.d66Validation.errorMessage).toBeDefined();
          expect(result.d66Validation.errorMessage).toContain('d66 table requires exactly 36 entries');
          expect(result.d66Validation.errorMessage).toContain(`found ${entryCount}`);
          
          // The error message should be the exact format that CustomDict will display
          expect(result.d66Validation.errorMessage).toBe(
            `d66 table requires exactly 36 entries, found ${entryCount}`
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('d66 Section Organization', () => {
  /**
   * Feature: d66-rolling-support, Property 11: d66 section organization
   * 
   * For any d66 table with section headers, the parser should organize entries 
   * by section in the same way as non-d66 tables.
   * 
   * Validates: Requirements 6.1
   */
  it('Property 11: d66 section organization - organizes sections identically to non-d66 tables', () => {
    // Generator for section names (alphanumeric strings with spaces)
    // Must have non-whitespace content after trimming
    const sectionNameGenerator = fc.stringMatching(/^[a-zA-Z0-9 ]{1,30}$/)
      .filter(s => s.trim().length > 0 && /[a-zA-Z0-9]/.test(s));

    // Generator for table entries (alphanumeric strings that don't start with #)
    // Must have non-whitespace content after trimming (parser trims all entries)
    // Avoid entries that look like they could be split or cause parsing issues
    const entryGenerator = fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9 !.,?'-]{1,49}$/)
      .filter(s => {
        const trimmed = s.trim();
        // Must have actual content after trimming, not start with #, and not contain newlines
        return trimmed.length > 0 && 
               /[a-zA-Z0-9]/.test(trimmed) && 
               !trimmed.startsWith('#') &&
               !trimmed.includes('\n') &&
               !trimmed.includes('\r');
      });

    // Test that d66 tables and non-d66 tables organize sections identically
    fc.assert(
      fc.property(
        fc.array(sectionNameGenerator, { minLength: 1, maxLength: 4 }),
        fc.array(entryGenerator, { minLength: 36, maxLength: 36 }),
        (sectionNames, entries) => {
          // Ensure section names are unique
          const uniqueSections = Array.from(new Set(sectionNames));
          if (uniqueSections.length === 0) return;

          // Distribute entries across sections
          const entriesPerSection = Math.floor(entries.length / uniqueSections.length);
          const remainder = entries.length % uniqueSections.length;

          // Build content with sections
          let content = '';
          let entryIndex = 0;

          for (let i = 0; i < uniqueSections.length; i++) {
            const sectionName = uniqueSections[i];
            content += `# ${sectionName}\n`;

            // Add entries for this section
            const numEntries = entriesPerSection + (i < remainder ? 1 : 0);
            for (let j = 0; j < numEntries && entryIndex < entries.length; j++) {
              content += entries[entryIndex] + '\n';
              entryIndex++;
            }
          }

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-regular.md');

          // Verify both are parsed
          expect(d66Result).toBeDefined();
          expect(nonD66Result).toBeDefined();

          // Verify d66 table is identified correctly
          expect(d66Result.d66Validation.isD66Table).toBe(true);
          expect(nonD66Result.d66Validation.isD66Table).toBe(false);

          // The key property: both should have the same number of entries in DEFAULT
          // regardless of whether it's identified as d66 or not
          expect(d66Result.values.DEFAULT.length).toBe(nonD66Result.values.DEFAULT.length);

          // Verify both have the same section structure
          const d66Sections = Object.keys(d66Result.values).sort();
          const nonD66Sections = Object.keys(nonD66Result.values).sort();
          expect(d66Sections).toEqual(nonD66Sections);

          // Verify each section has the same entries in both tables
          for (const section of d66Sections) {
            expect(d66Result.values[section]).toEqual(nonD66Result.values[section]);
          }

          // Verify DEFAULT section contains all entries in both tables
          expect(d66Result.values.DEFAULT).toEqual(nonD66Result.values.DEFAULT);

          // Verify each named section exists in both tables
          for (const sectionName of uniqueSections) {
            // Parser normalizes section names: trims and lowercases them
            const normalizedName = sectionName.trim().toLowerCase();
            // Only check sections that actually have entries
            // (some section names might be parsed as curve settings)
            if (d66Result.values[normalizedName]) {
              expect(nonD66Result.values[normalizedName]).toBeDefined();
              expect(d66Result.values[normalizedName]).toEqual(nonD66Result.values[normalizedName]);
            }
          }

          // Verify curves are organized the same way
          const d66Curves = Object.keys(d66Result.curves).sort();
          const nonD66Curves = Object.keys(nonD66Result.curves).sort();
          expect(d66Curves).toEqual(nonD66Curves);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 11: d66 section organization - handles single section correctly', () => {
    // Test edge case: single section with all 36 entries
    const entryGenerator = fc.stringMatching(/^[a-zA-Z0-9 !.,?'-]{2,50}$/)
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && /[a-zA-Z0-9]/.test(trimmed) && !trimmed.startsWith('#');
      });

    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-zA-Z0-9 ]{1,30}$/).filter(s => s.trim().length > 0 && /[a-zA-Z0-9]/.test(s)),
        fc.array(entryGenerator, { minLength: 36, maxLength: 36 }),
        (sectionName, entries) => {
          // Build content with single section
          let content = `# ${sectionName}\n`;
          content += entries.join('\n');

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-regular.md');

          // Verify section structure is identical
          expect(Object.keys(d66Result.values).sort()).toEqual(Object.keys(nonD66Result.values).sort());

          // Verify DEFAULT section has all entries
          expect(d66Result.values.DEFAULT).toEqual(nonD66Result.values.DEFAULT);

          // Verify named section has all entries
          const normalizedName = sectionName.trim().toLowerCase();
          if (d66Result.values[normalizedName]) {
            expect(d66Result.values[normalizedName]).toEqual(nonD66Result.values[normalizedName]);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 11: d66 section organization - handles no sections correctly', () => {
    // Test edge case: no sections, just 36 entries
    const entryGenerator = fc.stringMatching(/^[a-zA-Z0-9 !.,?'-]{2,50}$/)
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && /[a-zA-Z0-9]/.test(trimmed) && !trimmed.startsWith('#');
      });

    fc.assert(
      fc.property(
        fc.array(entryGenerator, { minLength: 36, maxLength: 36 }),
        (entries) => {
          // Build content without sections
          const content = entries.join('\n');

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-regular.md');

          // Verify section structure is identical (should only have DEFAULT)
          expect(Object.keys(d66Result.values).sort()).toEqual(Object.keys(nonD66Result.values).sort());
          expect(Object.keys(d66Result.values)).toEqual(['DEFAULT']);

          // Verify DEFAULT section has all entries
          expect(d66Result.values.DEFAULT).toEqual(nonD66Result.values.DEFAULT);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('d66 Number Prefix Preservation', () => {
  /**
   * Feature: d66-rolling-support, Property 15: d66 number prefix preservation
   * 
   * For any d66 table entry starting with a valid d66 number (11-66) followed by 
   * a separator, the parser should preserve the number in the entry content.
   * 
   * Validates: Requirements 7.1, 7.2
   */
  it('Property 15: d66 number prefix preservation - preserves d66 numbers in entries', () => {
    // Generator for valid d66 values (11-66)
    const validD66Generator = fc.integer({ min: 1, max: 6 }).chain(tens =>
      fc.integer({ min: 1, max: 6 }).map(ones => tens * 10 + ones)
    );

    // Generator for separators that should be recognized
    const separatorGenerator = fc.constantFrom('. ', ': ', ' - ', ') ', ' ');

    // Generator for entry text (non-empty strings that don't start with #)
    const entryTextGenerator = fc.string({ minLength: 1, maxLength: 100 })
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && !trimmed.startsWith('#');
      });

    // Test that entries with d66 prefixes are preserved in the parsed content
    fc.assert(
      fc.property(
        validD66Generator,
        separatorGenerator,
        entryTextGenerator,
        (d66Value, separator, entryText) => {
          // Create an entry with d66 prefix
          const entryWithPrefix = `${d66Value}${separator}${entryText}`;
          
          // Create a table with 36 entries (all with the same format for simplicity)
          const entries = Array.from({ length: 36 }, (_, i) => {
            const d66 = Math.floor((i / 6) + 1) * 10 + ((i % 6) + 1);
            return `${d66}${separator}Entry ${i + 1}`;
          });
          
          const content = entries.join('\n');
          
          // Parse the table
          const result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');
          
          // Verify it's a valid d66 table
          expect(result.d66Validation.isD66Table).toBe(true);
          expect(result.d66Validation.isValid).toBe(true);
          
          // Verify that entries are preserved with their d66 prefixes
          // The parser should NOT strip the d66 prefix - it should preserve the full line
          expect(result.values.DEFAULT.length).toBe(36);
          
          // Check that the first entry still has its d66 prefix
          const firstEntry = result.values.DEFAULT[0];
          expect(firstEntry).toMatch(/^[1-6][1-6][\s.\-:)]/);
          
          // Verify each entry in the parsed result still contains its d66 prefix
          for (let i = 0; i < 36; i++) {
            const entry = result.values.DEFAULT[i];
            const expectedD66 = Math.floor((i / 6) + 1) * 10 + ((i % 6) + 1);
            
            // The entry should start with the d66 number
            expect(entry).toContain(`${expectedD66}`);
            
            // The entry should contain the text after the separator
            expect(entry).toContain(`Entry ${i + 1}`);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 15: d66 number prefix preservation - entries without prefixes are unchanged', () => {
    // Generator for entry text without d66 prefixes
    const plainEntryGenerator = fc.string({ minLength: 1, maxLength: 100 })
      .filter(s => {
        const trimmed = s.trim();
        // Ensure it doesn't accidentally start with a d66 pattern
        return trimmed.length > 0 && 
               !trimmed.startsWith('#') && 
               !/^[1-6][1-6][\s.\-:)]/.test(trimmed);
      });

    fc.assert(
      fc.property(
        plainEntryGenerator,
        (entryText) => {
          // Create a table with 36 plain entries (no d66 prefixes)
          const entries = Array.from({ length: 36 }, (_, i) => `${entryText} ${i + 1}`);
          const content = entries.join('\n');
          
          // Parse the table
          const result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');
          
          // Verify it's a valid d66 table
          expect(result.d66Validation.isD66Table).toBe(true);
          expect(result.d66Validation.isValid).toBe(true);
          
          // Verify that entries are preserved exactly as written (after trimming)
          expect(result.values.DEFAULT.length).toBe(36);
          
          // Check that entries don't have d66 prefixes added
          // Parser trims all entries, so we compare against trimmed versions
          for (let i = 0; i < 36; i++) {
            const entry = result.values.DEFAULT[i];
            const expectedEntry = `${entryText} ${i + 1}`.trim();
            expect(entry).toBe(expectedEntry);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('d66 Template Substitution', () => {
  /**
   * Feature: d66-rolling-support, Property 12: d66 template substitution
   * 
   * For any d66 table entry containing template placeholders, the oracle system 
   * should perform substitution following the same rules as non-d66 tables.
   * 
   * Validates: Requirements 6.2
   */
  it('Property 12: d66 template substitution - processes templates identically to non-d66 tables', () => {
    // Generator for template keys (alphanumeric strings)
    const templateKeyGenerator = fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9 ]{0,19}$/)
      .filter(s => s.trim().length > 0);

    // Generator for template values with placeholders
    const templateValueGenerator = fc.tuple(
      fc.string({ minLength: 1, maxLength: 30 }).filter(s => s.trim().length > 0),
      fc.array(fc.stringMatching(/^[a-z]{2,10}$/), { minLength: 1, maxLength: 3 }),
      fc.string({ minLength: 1, maxLength: 30 }).filter(s => s.trim().length > 0)
    ).map(([prefix, placeholders, suffix]) => {
      // Create a template like "prefix {placeholder1} middle {placeholder2} suffix"
      const parts = [prefix];
      for (const placeholder of placeholders) {
        parts.push(`{${placeholder}}`);
      }
      parts.push(suffix);
      return parts.join(' ');
    });

    // Generator for section entries (simple strings that can be referenced by templates)
    const sectionEntryGenerator = fc.stringMatching(/^[a-zA-Z0-9 !.,?'-]{2,50}$/)
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && /[a-zA-Z0-9]/.test(trimmed) && !trimmed.startsWith('#');
      });

    fc.assert(
      fc.property(
        templateKeyGenerator,
        templateValueGenerator,
        fc.array(sectionEntryGenerator, { minLength: 36, maxLength: 36 }),
        (templateKey, templateValue, entries) => {
          // Build content with frontmatter template
          const frontmatter = `---\n${templateKey}: "${templateValue}"\n---\n`;
          const content = frontmatter + entries.join('\n');

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-regular.md');

          // Verify both are parsed
          expect(d66Result).toBeDefined();
          expect(nonD66Result).toBeDefined();

          // Verify d66 table is identified correctly
          expect(d66Result.d66Validation.isD66Table).toBe(true);
          expect(d66Result.d66Validation.isValid).toBe(true);
          expect(nonD66Result.d66Validation.isD66Table).toBe(false);

          // The key property: both should have the same templates
          expect(d66Result.templates.length).toBe(nonD66Result.templates.length);

          // Verify template structure is identical
          for (let i = 0; i < d66Result.templates.length; i++) {
            const d66Template = d66Result.templates[i];
            const nonD66Template = nonD66Result.templates[i];

            // Template key should be the same
            expect(d66Template.key).toBe(nonD66Template.key);

            // Template value should be the same
            expect(d66Template.value).toBe(nonD66Template.value);

            // Template properties should be the same
            expect(d66Template.capitalize).toBe(nonD66Template.capitalize);
            expect(d66Template.upcase).toBe(nonD66Template.upcase);
            expect(d66Template.repeat).toBe(nonD66Template.repeat);
          }

          // Verify entries are parsed the same way
          expect(d66Result.values.DEFAULT.length).toBe(nonD66Result.values.DEFAULT.length);
          expect(d66Result.values.DEFAULT).toEqual(nonD66Result.values.DEFAULT);

          // Verify mode is the same
          expect(d66Result.mode).toBe(nonD66Result.mode);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 12: d66 template substitution - handles multiple templates correctly', () => {
    // Test with multiple templates
    const templateGenerator = fc.tuple(
      fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9]{0,9}$/),
      fc.string({ minLength: 5, maxLength: 50 }).filter(s => s.trim().length > 0)
    );

    const sectionEntryGenerator = fc.stringMatching(/^[a-zA-Z0-9 !.,?'-]{2,50}$/)
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && /[a-zA-Z0-9]/.test(trimmed) && !trimmed.startsWith('#');
      });

    fc.assert(
      fc.property(
        fc.array(templateGenerator, { minLength: 1, maxLength: 5 }),
        fc.array(sectionEntryGenerator, { minLength: 36, maxLength: 36 }),
        (templates, entries) => {
          // Build content with multiple templates
          let frontmatter = '---\n';
          for (const [key, value] of templates) {
            frontmatter += `${key}: "${value}"\n`;
          }
          frontmatter += '---\n';
          const content = frontmatter + entries.join('\n');

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-regular.md');

          // Verify both have the same number of templates
          expect(d66Result.templates.length).toBe(nonD66Result.templates.length);

          // Verify each template is identical
          for (let i = 0; i < d66Result.templates.length; i++) {
            expect(d66Result.templates[i].key).toBe(nonD66Result.templates[i].key);
            expect(d66Result.templates[i].value).toBe(nonD66Result.templates[i].value);
          }

          // Verify entries are the same
          expect(d66Result.values.DEFAULT).toEqual(nonD66Result.values.DEFAULT);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 12: d66 template substitution - handles templates with sections correctly', () => {
    // Test templates that reference sections
    const sectionNameGenerator = fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9 ]{0,19}$/)
      .filter(s => s.trim().length > 0 && /[a-zA-Z]/.test(s));

    const entryGenerator = fc.stringMatching(/^[a-zA-Z0-9 !.,?'-]{2,50}$/)
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && /[a-zA-Z0-9]/.test(trimmed) && !trimmed.startsWith('#');
      });

    fc.assert(
      fc.property(
        fc.array(sectionNameGenerator, { minLength: 2, maxLength: 3 }),
        fc.array(entryGenerator, { minLength: 36, maxLength: 36 }),
        (sectionNames, entries) => {
          // Ensure unique section names
          const uniqueSections = Array.from(new Set(sectionNames));
          if (uniqueSections.length < 2) return;

          // Create a template that references sections
          const templateValue = uniqueSections.map(s => `{${s.toLowerCase()}}`).join(' and ');
          const frontmatter = `---\ntemplate: "${templateValue}"\n---\n`;

          // Build content with sections
          let content = frontmatter;
          const entriesPerSection = Math.floor(entries.length / uniqueSections.length);
          let entryIndex = 0;

          for (let i = 0; i < uniqueSections.length; i++) {
            content += `# ${uniqueSections[i]}\n`;
            const numEntries = entriesPerSection + (i < entries.length % uniqueSections.length ? 1 : 0);
            for (let j = 0; j < numEntries && entryIndex < entries.length; j++) {
              content += entries[entryIndex] + '\n';
              entryIndex++;
            }
          }

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-regular.md');

          // Verify templates are identical
          expect(d66Result.templates.length).toBe(nonD66Result.templates.length);
          if (d66Result.templates.length > 0) {
            expect(d66Result.templates[0].value).toBe(nonD66Result.templates[0].value);
          }

          // Verify sections are organized the same way
          expect(Object.keys(d66Result.values).sort()).toEqual(Object.keys(nonD66Result.values).sort());

          // Verify each section has the same entries
          for (const section of Object.keys(d66Result.values)) {
            expect(d66Result.values[section]).toEqual(nonD66Result.values[section]);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 12: d66 template substitution - handles template modifiers correctly', () => {
    // Test templates with modifiers like repeat (x2), weight (^3), capitalization
    const templateKeyGenerator = fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9]{0,9}$/);
    const templateValueGenerator = fc.string({ minLength: 5, maxLength: 50 })
      .filter(s => s.trim().length > 0);

    const modifierGenerator = fc.constantFrom(
      '', // no modifier
      ' x2', // repeat
      ' x3',
      ' ^2', // weight
      ' ^3'
    );

    const entryGenerator = fc.stringMatching(/^[a-zA-Z0-9 !.,?'-]{2,50}$/)
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && /[a-zA-Z0-9]/.test(trimmed) && !trimmed.startsWith('#');
      });

    fc.assert(
      fc.property(
        templateKeyGenerator,
        modifierGenerator,
        templateValueGenerator,
        fc.array(entryGenerator, { minLength: 36, maxLength: 36 }),
        (templateKey, modifier, templateValue, entries) => {
          // Build content with template modifier
          const frontmatter = `---\n${templateKey}${modifier}: "${templateValue}"\n---\n`;
          const content = frontmatter + entries.join('\n');

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-regular.md');

          // Verify both have the same number of templates (accounting for weight expansion)
          expect(d66Result.templates.length).toBe(nonD66Result.templates.length);

          // Verify template properties are identical
          for (let i = 0; i < d66Result.templates.length; i++) {
            expect(d66Result.templates[i].value).toBe(nonD66Result.templates[i].value);
            expect(d66Result.templates[i].repeat).toBe(nonD66Result.templates[i].repeat);
            expect(d66Result.templates[i].capitalize).toBe(nonD66Result.templates[i].capitalize);
            expect(d66Result.templates[i].upcase).toBe(nonD66Result.templates[i].upcase);
          }

          // Verify entries are the same
          expect(d66Result.values.DEFAULT).toEqual(nonD66Result.values.DEFAULT);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('d66 Markdown Rendering', () => {
  /**
   * Feature: d66-rolling-support, Property 13: d66 markdown rendering
   * 
   * For any d66 table entry containing markdown formatting, the displayed result 
   * should render the markdown correctly.
   * 
   * Validates: Requirements 6.3
   */
  it('Property 13: d66 markdown rendering - preserves markdown in entries identically to non-d66 tables', () => {
    // Generator for markdown-formatted text
    // Include common markdown patterns: bold, italic, links, code, etc.
    const markdownPatternGenerator = fc.oneof(
      // Bold text
      fc.string({ minLength: 1, maxLength: 30 })
        .filter(s => s.trim().length > 0 && !s.includes('*') && !s.includes('#'))
        .map(s => `**${s}**`),
      // Italic text
      fc.string({ minLength: 1, maxLength: 30 })
        .filter(s => s.trim().length > 0 && !s.includes('*') && !s.includes('#'))
        .map(s => `*${s}*`),
      // Inline code
      fc.string({ minLength: 1, maxLength: 30 })
        .filter(s => s.trim().length > 0 && !s.includes('`') && !s.includes('#'))
        .map(s => `\`${s}\``),
      // Links
      fc.tuple(
        fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0 && !s.includes('[') && !s.includes(']')),
        fc.string({ minLength: 1, maxLength: 30 }).filter(s => s.trim().length > 0)
      ).map(([text, url]) => `[${text}](${url})`),
      // Plain text with markdown-like characters
      fc.string({ minLength: 1, maxLength: 50 })
        .filter(s => s.trim().length > 0 && !s.startsWith('#'))
    );

    // Generator for entries with markdown formatting
    const markdownEntryGenerator = fc.tuple(
      fc.string({ minLength: 0, maxLength: 20 }).filter(s => !s.includes('#')),
      markdownPatternGenerator,
      fc.string({ minLength: 0, maxLength: 20 }).filter(s => !s.includes('#'))
    ).map(([prefix, markdown, suffix]) => {
      const entry = `${prefix} ${markdown} ${suffix}`.trim();
      // Ensure it doesn't start with # (would be treated as header)
      return entry.startsWith('#') ? entry.substring(1) : entry;
    }).filter(s => {
      const trimmed = s.trim();
      // Exclude entries with weight syntax (` ^N` or ` !N` at the end)
      // Exclude entries that start with # (headers)
      return trimmed.length > 0 && 
             !trimmed.startsWith('#') && 
             !/\s+[\^!]\d+$/.test(trimmed);
    });

    fc.assert(
      fc.property(
        fc.array(markdownEntryGenerator, { minLength: 36, maxLength: 36 }),
        (entries) => {
          // Build content with markdown entries
          const content = entries.join('\n');

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-regular.md');

          // Verify both are parsed
          expect(d66Result).toBeDefined();
          expect(nonD66Result).toBeDefined();

          // Verify d66 table is identified correctly
          expect(d66Result.d66Validation.isD66Table).toBe(true);
          expect(d66Result.d66Validation.isValid).toBe(true);
          expect(nonD66Result.d66Validation.isD66Table).toBe(false);

          // The key property: markdown content should be preserved identically
          // in both d66 and non-d66 tables
          expect(d66Result.values.DEFAULT.length).toBe(nonD66Result.values.DEFAULT.length);
          expect(d66Result.values.DEFAULT.length).toBe(36);

          // Verify each entry preserves markdown identically
          for (let i = 0; i < 36; i++) {
            const d66Entry = d66Result.values.DEFAULT[i];
            const nonD66Entry = nonD66Result.values.DEFAULT[i];
            
            // Both should have the same markdown content
            expect(d66Entry).toBe(nonD66Entry);
            
            // Verify the markdown is preserved (not stripped or modified)
            const originalEntry = entries[i].trim();
            expect(d66Entry).toBe(originalEntry);
            
            // Verify markdown patterns are still present in the parsed entry
            if (originalEntry.includes('**')) {
              expect(d66Entry).toContain('**');
            }
            if (originalEntry.includes('*') && !originalEntry.includes('**')) {
              expect(d66Entry).toContain('*');
            }
            if (originalEntry.includes('`')) {
              expect(d66Entry).toContain('`');
            }
            if (originalEntry.includes('[') && originalEntry.includes(']')) {
              expect(d66Entry).toContain('[');
              expect(d66Entry).toContain(']');
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 13: d66 markdown rendering - handles complex markdown correctly', () => {
    // Test with more complex markdown patterns
    const complexMarkdownGenerator = fc.oneof(
      // Bold + italic
      fc.string({ minLength: 1, maxLength: 20 })
        .filter(s => s.trim().length > 0 && !s.includes('*') && !s.includes('#'))
        .map(s => `***${s}***`),
      // Multiple formatting in one line
      fc.tuple(
        fc.string({ minLength: 1, maxLength: 15 }).filter(s => s.trim().length > 0 && !s.includes('*')),
        fc.string({ minLength: 1, maxLength: 15 }).filter(s => s.trim().length > 0 && !s.includes('`')),
        fc.string({ minLength: 1, maxLength: 15 }).filter(s => s.trim().length > 0)
      ).map(([bold, code, plain]) => `**${bold}** with \`${code}\` and ${plain}`),
      // Nested markdown
      fc.tuple(
        fc.string({ minLength: 1, maxLength: 15 }).filter(s => s.trim().length > 0 && !s.includes('*')),
        fc.string({ minLength: 1, maxLength: 15 }).filter(s => s.trim().length > 0 && !s.includes('*'))
      ).map(([outer, inner]) => `**${outer} *${inner}* text**`),
      // Plain text for comparison
      fc.string({ minLength: 1, maxLength: 50 })
        .filter(s => s.trim().length > 0 && !s.startsWith('#'))
    ).filter(s => {
      const trimmed = s.trim();
      // Exclude entries with weight syntax and headers
      return trimmed.length > 0 && 
             !trimmed.startsWith('#') && 
             !/\s+[\^!]\d+$/.test(trimmed);
    });

    fc.assert(
      fc.property(
        fc.array(complexMarkdownGenerator, { minLength: 36, maxLength: 36 }),
        (entries) => {
          const content = entries.join('\n');

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-regular.md');

          // Verify markdown is preserved identically in both
          expect(d66Result.values.DEFAULT).toEqual(nonD66Result.values.DEFAULT);

          // Verify all entries are present
          expect(d66Result.values.DEFAULT.length).toBe(36);

          // Verify markdown content is not stripped or modified
          for (let i = 0; i < 36; i++) {
            const originalEntry = entries[i].trim();
            const parsedEntry = d66Result.values.DEFAULT[i];
            
            // The parser should preserve the markdown exactly (after trimming)
            expect(parsedEntry).toBe(originalEntry);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 13: d66 markdown rendering - handles markdown with sections correctly', () => {
    // Test that markdown is preserved when entries are organized in sections
    const sectionNameGenerator = fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9 ]{0,19}$/)
      .filter(s => s.trim().length > 0 && /[a-zA-Z]/.test(s));

    const markdownEntryGenerator = fc.oneof(
      fc.string({ minLength: 1, maxLength: 20 })
        .filter(s => s.trim().length > 0 && !s.includes('*') && !s.includes('#'))
        .map(s => `**${s}**`),
      fc.string({ minLength: 1, maxLength: 20 })
        .filter(s => s.trim().length > 0 && !s.includes('`') && !s.includes('#'))
        .map(s => `\`${s}\``),
      fc.string({ minLength: 1, maxLength: 30 })
        .filter(s => s.trim().length > 0 && !s.startsWith('#'))
    ).filter(s => {
      const trimmed = s.trim();
      // Exclude entries with weight syntax and headers
      return trimmed.length > 0 && 
             !trimmed.startsWith('#') && 
             !/\s+[\^!]\d+$/.test(trimmed);
    });

    fc.assert(
      fc.property(
        fc.array(sectionNameGenerator, { minLength: 2, maxLength: 3 }),
        fc.array(markdownEntryGenerator, { minLength: 36, maxLength: 36 }),
        (sectionNames, entries) => {
          // Ensure unique section names
          const uniqueSections = Array.from(new Set(sectionNames));
          if (uniqueSections.length < 2) return;

          // Build content with sections
          let content = '';
          const entriesPerSection = Math.floor(entries.length / uniqueSections.length);
          let entryIndex = 0;

          for (let i = 0; i < uniqueSections.length; i++) {
            content += `# ${uniqueSections[i]}\n`;
            const numEntries = entriesPerSection + (i < entries.length % uniqueSections.length ? 1 : 0);
            for (let j = 0; j < numEntries && entryIndex < entries.length; j++) {
              content += entries[entryIndex] + '\n';
              entryIndex++;
            }
          }

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'test-regular.md');

          // Verify markdown is preserved identically in both
          expect(d66Result.values.DEFAULT).toEqual(nonD66Result.values.DEFAULT);

          // Verify each section has the same markdown content
          for (const section of Object.keys(d66Result.values)) {
            expect(d66Result.values[section]).toEqual(nonD66Result.values[section]);
          }

          // Verify markdown patterns are preserved in all entries
          for (const entry of d66Result.values.DEFAULT) {
            // If the original entries had markdown, it should still be there
            const matchingOriginal = entries.find(e => e.trim() === entry);
            if (matchingOriginal) {
              expect(entry).toBe(matchingOriginal.trim());
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('d66 Subfolder Organization', () => {
  /**
   * Feature: d66-rolling-support, Property 14: d66 subfolder organization
   * 
   * For any d66 table in a subfolder, the UI should create tabs and buttons 
   * following the same organization rules as non-d66 tables.
   * 
   * This property tests that the parser produces identical output structure for
   * d66 and non-d66 tables, which enables the view layer to organize them
   * identically in the UI (tabs, buttons, etc.).
   * 
   * Validates: Requirements 6.4
   */
  it('Property 14: d66 subfolder organization - parser output structure is identical for d66 and non-d66 tables', () => {
    // Generator for table entries
    const entryGenerator = fc.stringMatching(/^[a-zA-Z0-9 !.,?'-]{2,50}$/)
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && /[a-zA-Z0-9]/.test(trimmed) && !trimmed.startsWith('#');
      });

    // Generator for section names (to test section organization)
    const sectionNameGenerator = fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9 ]{0,19}$/)
      .filter(s => s.trim().length > 0 && /[a-zA-Z]/.test(s));

    // Generator for templates (to test template organization)
    const templateGenerator = fc.tuple(
      fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9]{0,9}$/),
      fc.string({ minLength: 5, maxLength: 50 }).filter(s => s.trim().length > 0)
    );

    fc.assert(
      fc.property(
        fc.array(entryGenerator, { minLength: 36, maxLength: 36 }),
        fc.option(fc.array(sectionNameGenerator, { minLength: 1, maxLength: 3 }), { nil: undefined }),
        fc.option(fc.array(templateGenerator, { minLength: 1, maxLength: 3 }), { nil: undefined }),
        (entries, maybeSections, maybeTemplates) => {
          // Build content with optional sections and templates
          let content = '';

          // Add templates if present
          if (maybeTemplates && maybeTemplates.length > 0) {
            content += '---\n';
            for (const [key, value] of maybeTemplates) {
              content += `${key}: "${value}"\n`;
            }
            content += '---\n';
          }

          // Add entries with optional sections
          if (maybeSections && maybeSections.length > 0) {
            const uniqueSections = Array.from(new Set(maybeSections));
            const entriesPerSection = Math.floor(entries.length / uniqueSections.length);
            let entryIndex = 0;

            for (let i = 0; i < uniqueSections.length; i++) {
              content += `# ${uniqueSections[i]}\n`;
              const numEntries = entriesPerSection + (i < entries.length % uniqueSections.length ? 1 : 0);
              for (let j = 0; j < numEntries && entryIndex < entries.length; j++) {
                content += entries[entryIndex] + '\n';
                entryIndex++;
              }
            }
          } else {
            content += entries.join('\n');
          }

          // Parse as d66 table (simulating a file in a subfolder with "d66" in name)
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'subfolder-d66.md');

          // Parse as non-d66 table (simulating a file in a subfolder without "d66" in name)
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'subfolder-regular.md');

          // The key property: both should have identical structure
          // This ensures the view layer will organize them identically

          // 1. Same mode
          expect(d66Result.mode).toBe(nonD66Result.mode);

          // 2. Same number of templates
          expect(d66Result.templates.length).toBe(nonD66Result.templates.length);

          // 3. Same template structure
          for (let i = 0; i < d66Result.templates.length; i++) {
            expect(d66Result.templates[i].key).toBe(nonD66Result.templates[i].key);
            expect(d66Result.templates[i].value).toBe(nonD66Result.templates[i].value);
            expect(d66Result.templates[i].capitalize).toBe(nonD66Result.templates[i].capitalize);
            expect(d66Result.templates[i].upcase).toBe(nonD66Result.templates[i].upcase);
            expect(d66Result.templates[i].repeat).toBe(nonD66Result.templates[i].repeat);
          }

          // 4. Same section keys (which determine UI organization)
          const d66Sections = Object.keys(d66Result.values).sort();
          const nonD66Sections = Object.keys(nonD66Result.values).sort();
          expect(d66Sections).toEqual(nonD66Sections);

          // 5. Same entries in each section
          for (const section of d66Sections) {
            expect(d66Result.values[section]).toEqual(nonD66Result.values[section]);
          }

          // 6. Same curve structure
          const d66Curves = Object.keys(d66Result.curves).sort();
          const nonD66Curves = Object.keys(nonD66Result.curves).sort();
          expect(d66Curves).toEqual(nonD66Curves);

          for (const curve of d66Curves) {
            expect(d66Result.curves[curve]).toBe(nonD66Result.curves[curve]);
          }

          // 7. Verify d66 validation doesn't affect structure
          expect(d66Result.d66Validation.isD66Table).toBe(true);
          expect(d66Result.d66Validation.isValid).toBe(true);
          expect(nonD66Result.d66Validation.isD66Table).toBe(false);

          // The only difference should be the d66 validation state
          // Everything else (mode, templates, values, curves) should be identical
          // This ensures the view layer will create the same tabs and buttons
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 14: d66 subfolder organization - handles complex nested structures identically', () => {
    // Test with more complex structures that might appear in subfolders
    const entryGenerator = fc.stringMatching(/^[a-zA-Z0-9 !.,?'-]{2,50}$/)
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && /[a-zA-Z0-9]/.test(trimmed) && !trimmed.startsWith('#');
      });

    const sectionNameGenerator = fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9 ]{0,19}$/)
      .filter(s => s.trim().length > 0 && /[a-zA-Z]/.test(s));

    fc.assert(
      fc.property(
        fc.array(sectionNameGenerator, { minLength: 2, maxLength: 4 }),
        fc.array(entryGenerator, { minLength: 36, maxLength: 36 }),
        fc.record({
          hasTemplate: fc.boolean(),
          templateKey: fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9]{0,9}$/),
          templateValue: fc.string({ minLength: 5, maxLength: 50 }).filter(s => s.trim().length > 0)
        }),
        (sectionNames, entries, templateConfig) => {
          // Ensure unique section names
          const uniqueSections = Array.from(new Set(sectionNames));
          if (uniqueSections.length < 2) return;

          // Build complex content
          let content = '';

          // Add template if configured
          if (templateConfig.hasTemplate) {
            content += '---\n';
            content += `${templateConfig.templateKey}: "${templateConfig.templateValue}"\n`;
            content += '---\n';
          }

          // Add sections with entries
          const entriesPerSection = Math.floor(entries.length / uniqueSections.length);
          let entryIndex = 0;

          for (let i = 0; i < uniqueSections.length; i++) {
            content += `# ${uniqueSections[i]}\n`;
            const numEntries = entriesPerSection + (i < entries.length % uniqueSections.length ? 1 : 0);
            for (let j = 0; j < numEntries && entryIndex < entries.length; j++) {
              content += entries[entryIndex] + '\n';
              entryIndex++;
            }
          }

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'nested/subfolder/table-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'nested/subfolder/table-regular.md');

          // Verify identical structure
          expect(d66Result.mode).toBe(nonD66Result.mode);
          expect(d66Result.templates.length).toBe(nonD66Result.templates.length);
          expect(Object.keys(d66Result.values).sort()).toEqual(Object.keys(nonD66Result.values).sort());
          expect(Object.keys(d66Result.curves).sort()).toEqual(Object.keys(nonD66Result.curves).sort());

          // Verify all sections have identical content
          for (const section of Object.keys(d66Result.values)) {
            expect(d66Result.values[section]).toEqual(nonD66Result.values[section]);
          }

          // Verify templates are identical
          for (let i = 0; i < d66Result.templates.length; i++) {
            expect(d66Result.templates[i]).toEqual(nonD66Result.templates[i]);
          }

          // The view layer uses this structure to create tabs and buttons
          // Since the structure is identical, the UI organization will be identical
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 14: d66 subfolder organization - preserves curve settings identically', () => {
    // Test that curve settings (used for weighted rolling) are preserved identically
    const entryGenerator = fc.stringMatching(/^[a-zA-Z0-9 !.,?'-]{2,50}$/)
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && /[a-zA-Z0-9]/.test(trimmed) && !trimmed.startsWith('#');
      });

    const sectionWithCurveGenerator = fc.tuple(
      fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9 ]{0,19}$/)
        .filter(s => s.trim().length > 0 && /[a-zA-Z]/.test(s)),
      fc.integer({ min: 1, max: 5 })
    ).map(([name, curve]) => `${name} ${curve}d`);

    fc.assert(
      fc.property(
        fc.array(sectionWithCurveGenerator, { minLength: 2, maxLength: 3 }),
        fc.array(entryGenerator, { minLength: 36, maxLength: 36 }),
        (sectionsWithCurves, entries) => {
          // Ensure unique section names
          const uniqueSections = Array.from(new Set(sectionsWithCurves));
          if (uniqueSections.length < 2) return;

          // Build content with curve settings
          let content = '';
          const entriesPerSection = Math.floor(entries.length / uniqueSections.length);
          let entryIndex = 0;

          for (let i = 0; i < uniqueSections.length; i++) {
            content += `# ${uniqueSections[i]}\n`;
            const numEntries = entriesPerSection + (i < entries.length % uniqueSections.length ? 1 : 0);
            for (let j = 0; j < numEntries && entryIndex < entries.length; j++) {
              content += entries[entryIndex] + '\n';
              entryIndex++;
            }
          }

          // Parse as d66 table
          const d66Result = parseFileContent(content, DEFAULT_SETTINGS, 'subfolder-d66.md');

          // Parse as non-d66 table
          const nonD66Result = parseFileContent(content, DEFAULT_SETTINGS, 'subfolder-regular.md');

          // Verify curve structure is identical
          expect(Object.keys(d66Result.curves).sort()).toEqual(Object.keys(nonD66Result.curves).sort());

          for (const curveKey of Object.keys(d66Result.curves)) {
            expect(d66Result.curves[curveKey]).toBe(nonD66Result.curves[curveKey]);
          }

          // Verify values structure is identical
          expect(Object.keys(d66Result.values).sort()).toEqual(Object.keys(nonD66Result.values).sort());

          // This ensures that weighted rolling behavior is identical
          // regardless of whether the table is d66 or not
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('d66 Plain Entry Parsing', () => {
  /**
   * Feature: d66-rolling-support, Property 16: d66 plain entry parsing
   * 
   * For any d66 table entry not starting with a d66 number pattern, the parser 
   * should treat the entire line as entry content (after trimming, which is 
   * standard parser behavior for all table types).
   * 
   * Validates: Requirements 7.3
   */
  it('Property 16: d66 plain entry parsing - treats entire line as content', () => {
    // Generator for entry text that does NOT start with d66 pattern
    // Must not start with [1-6][1-6] followed by separator
    const plainEntryGenerator = fc.string({ minLength: 1, maxLength: 100 })
      .filter(s => {
        const trimmed = s.trim();
        // Ensure it doesn't accidentally start with a d66 pattern
        // and has actual content
        // Also exclude entries that end with weight syntax (` ^N` or ` !N`)
        // which the parser strips as a separate feature
        return trimmed.length > 0 && 
               !trimmed.startsWith('#') && 
               !/^[1-6][1-6][\s.\-:)]/.test(trimmed) &&
               !/\s+[\^!]\d+$/.test(trimmed);
      });

    fc.assert(
      fc.property(
        fc.array(plainEntryGenerator, { minLength: 36, maxLength: 36 }),
        (entries) => {
          // Create a d66 table with plain entries (no d66 prefixes)
          const content = entries.join('\n');
          
          // Parse the table
          const result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');
          
          // Verify it's a valid d66 table
          expect(result.d66Validation.isD66Table).toBe(true);
          expect(result.d66Validation.isValid).toBe(true);
          expect(result.d66Validation.entryCount).toBe(36);
          
          // Verify that all entries are preserved
          expect(result.values.DEFAULT.length).toBe(36);
          
          // The key property: each entry should be the entire line content (trimmed)
          // The parser trims all entries, which is standard behavior for all table types
          for (let i = 0; i < 36; i++) {
            const originalEntry = entries[i];
            const parsedEntry = result.values.DEFAULT[i];
            
            // The parsed entry should be the trimmed original entry
            expect(parsedEntry).toBe(originalEntry.trim());
            
            // Verify no d66 prefix was added or stripped
            if (!/^[1-6][1-6][\s.\-:)]/.test(originalEntry.trim())) {
              // For entries without d66 prefix, the entire trimmed line is preserved
              expect(parsedEntry).toBe(originalEntry.trim());
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 16: d66 plain entry parsing - handles mixed content correctly', () => {
    // Test with a mix of entries with and without d66 prefixes
    const plainEntryGenerator = fc.string({ minLength: 1, maxLength: 50 })
      .filter(s => {
        const trimmed = s.trim();
        return trimmed.length > 0 && 
               !trimmed.startsWith('#') && 
               !/^[1-6][1-6][\s.\-:)]/.test(trimmed);
      });

    const d66EntryGenerator = fc.tuple(
      fc.integer({ min: 1, max: 6 }),
      fc.integer({ min: 1, max: 6 }),
      fc.constantFrom('. ', ': ', ' - ', ') '),
      fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0 && !s.trim().startsWith('#'))
    ).map(([tens, ones, sep, text]) => `${tens}${ones}${sep}${text}`);

    fc.assert(
      fc.property(
        fc.array(fc.oneof(plainEntryGenerator, d66EntryGenerator), { minLength: 36, maxLength: 36 }),
        (entries) => {
          // Create a d66 table with mixed entries
          const content = entries.join('\n');
          
          // Parse the table
          const result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');
          
          // Verify it's a valid d66 table
          expect(result.d66Validation.isD66Table).toBe(true);
          expect(result.d66Validation.isValid).toBe(true);
          
          // Verify all entries are preserved
          expect(result.values.DEFAULT.length).toBe(36);
          
          // Each entry should be preserved (trimmed, as per standard parser behavior)
          for (let i = 0; i < 36; i++) {
            const originalEntry = entries[i];
            const parsedEntry = result.values.DEFAULT[i];
            
            // The entire line should be preserved (after trimming)
            expect(parsedEntry).toBe(originalEntry.trim());
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 16: d66 plain entry parsing - preserves special characters and formatting', () => {
    // Test that plain entries with special characters are preserved
    const specialCharEntryGenerator = fc.string({ minLength: 1, maxLength: 100 })
      .filter(s => {
        const trimmed = s.trim();
        // Must not start with # or d66 pattern, but can contain any other characters
        // Also exclude entries that end with weight syntax (` ^N` or ` !N`)
        return trimmed.length > 0 && 
               !trimmed.startsWith('#') && 
               !/^[1-6][1-6][\s.\-:)]/.test(trimmed) &&
               !/\s+[\^!]\d+$/.test(trimmed);
      });

    fc.assert(
      fc.property(
        fc.array(specialCharEntryGenerator, { minLength: 36, maxLength: 36 }),
        (entries) => {
          const content = entries.join('\n');
          
          // Parse the table
          const result = parseFileContent(content, DEFAULT_SETTINGS, 'test-d66.md');
          
          // Verify it's a valid d66 table
          expect(result.d66Validation.isD66Table).toBe(true);
          expect(result.d66Validation.isValid).toBe(true);
          
          // Verify all entries are preserved with their special characters (after trimming)
          for (let i = 0; i < 36; i++) {
            const originalEntry = entries[i];
            const parsedEntry = result.values.DEFAULT[i];
            
            // The entire line content should be preserved (trimmed)
            expect(parsedEntry).toBe(originalEntry.trim());
            
            // Verify that special characters are not stripped or modified
            // (unless they're part of weight syntax, but that's a different feature)
            if (!originalEntry.match(/ +[\^!]\d+$/)) {
              expect(parsedEntry).toBe(originalEntry.trim());
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
