# Implementation Plan

- [x] 1. Add d66 rolling utility functions
  - Create `rollD66()` function in `src/utils/dice.ts` that generates valid d66 values (11-66)
  - Create `d66ToIndex()` function to map d66 values to array indices (0-35)
  - Create `indexToD66()` function for reverse mapping
  - _Requirements: 1.2_

- [x] 1.1 Write property test for d66 rolling
  - **Property 2: d66 roll validity**
  - **Validates: Requirements 1.2, 3.2**

- [x] 1.2 Write property test for d66 index mapping
  - **Property 3: d66 index mapping bijection**
  - **Validates: Requirements 1.2**

- [x] 2. Extend parser to detect and validate d66 tables
  - Add `isD66Filename()` function to detect "d66" in filenames
  - Extend `parseFileContent()` to accept filename parameter
  - Add entry counting logic that excludes headers, blank lines, and frontmatter
  - Add validation that returns error message if entry count is not exactly 36
  - Update return type to include d66 validation status
  - _Requirements: 1.1, 1.3, 1.4, 1.5_

- [x] 2.1 Write property test for d66 filename detection
  - **Property 1: d66 filename detection**
  - **Validates: Requirements 1.1**

- [x] 2.2 Write property test for d66 table validation
  - **Property 4: d66 table validation**
  - **Validates: Requirements 1.3, 1.4, 1.5**

- [x] 3. Update CustomDict to support d66 tables
  - Add `isD66Table` and `d66ValidationError` properties to `CustomDict` class
  - Update `parseFile()` to pass filename to parser and store d66 validation state
  - Modify `generateWord()` to check for d66 validation errors and return error message if present
  - Modify `generateWord()` to use `rollD66()` and `d66ToIndex()` when `isD66Table` is true
  - Update result formatting to include d66 numeric value in the output
  - _Requirements: 1.2, 1.6, 2.1, 2.2_

- [x] 3.1 Write property test for invalid d66 table error display
  - **Property 5: Invalid d66 table error display**
  - **Validates: Requirements 1.6**

- [x] 3.2 Write property test for d66 result display format
  - **Property 6: d66 result display format**
  - **Validates: Requirements 2.1, 2.3**

- [x] 3.3 Write property test for d66 clipboard content
  - **Property 7: d66 clipboard content**
  - **Validates: Requirements 2.2**

- [x] 4. Add d66 dice type to Dice class
  - Add "d66" case to `Dice` constructor
  - Override `addResult()` to use `rollD66()` for d66 type
  - Ensure d66 results display as two-digit values (11-66)
  - Verify d66 respects existing color coding and clipboard behavior
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 4.1 Write property test for d66 dice display format
  - **Property 8: d66 dice display format**
  - **Validates: Requirements 3.3**

- [x] 4.2 Write property test for d66 dice clipboard consistency
  - **Property 9: d66 dice clipboard consistency**
  - **Validates: Requirements 3.4**

- [x] 4.3 Write property test for d66 dice color coding
  - **Property 10: d66 dice color coding**
  - **Validates: Requirements 3.5**

- [x] 5. Create d66 icon
  - Add d66 SVG icon to `src/icons/index.ts` following existing dice icon patterns
  - Register the icon in the icon registry
  - _Requirements: 3.1_

- [x] 6. Add optional d66 number prefix parsing
  - Create `hasD66Prefix()` function to detect d66 numbers at start of entries
  - Create `stripD66Prefix()` function to remove d66 prefixes from entries
  - Update parser to preserve d66 number prefixes in entry content
  - Ensure entries without prefixes are handled correctly
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 6.1 Write property test for d66 number prefix preservation
  - **Property 15: d66 number prefix preservation**
  - **Validates: Requirements 7.1, 7.2**

- [x] 6.2 Write property test for d66 plain entry parsing
  - **Property 16: d66 plain entry parsing**
  - **Validates: Requirements 7.3**

- [x] 7. Verify d66 tables work with existing features
  - Test that d66 tables with section headers organize correctly
  - Test that d66 tables with templates perform substitution correctly
  - Test that d66 tables with markdown render correctly
  - Test that d66 tables in subfolders create appropriate tabs/buttons
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 7.1 Write property test for d66 section organization
  - **Property 11: d66 section organization**
  - **Validates: Requirements 6.1**

- [x] 7.2 Write property test for d66 template substitution
  - **Property 12: d66 template substitution**
  - **Validates: Requirements 6.2**

- [x] 7.3 Write property test for d66 markdown rendering
  - **Property 13: d66 markdown rendering**
  - **Validates: Requirements 6.3**

- [x] 7.4 Write property test for d66 subfolder organization
  - **Property 14: d66 subfolder organization**
  - **Validates: Requirements 6.4**

- [x] 8. Create test vault structure
  - Create `test-vault/` directory in repository root
  - Create `.obsidian/` directory with minimal config
  - Create `.obsidian/plugins/solo-rpg-toolkit/` directory
  - Create `Tables/` directory for sample oracle files
  - Add README.md explaining test vault usage
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 9. Create sample d66 tables for test vault
  - Create `Tables/encounters d66.md` with 36 simple entries
  - Create `Tables/rumors-d66.md` with 36 numbered entries (11-66)
  - Create `Tables/regular-table.md` as non-d66 comparison
  - Create `Tables/sections-d66.md` with sections to test section support
  - _Requirements: 4.4, 4.5_

- [x] 10. Update build system to deploy to test vault
  - Modify `esbuild.config.mjs` to copy built files to test vault
  - Add logic to copy `main.js`, `styles.css`, and `manifest.json` to test vault plugins directory
  - Add new npm script `dev:vault` for watch mode with test vault deployment
  - Add new npm script `build:vault` for one-time build with test vault deployment
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 11. Final integration testing
  - Open test vault in Obsidian and verify plugin loads
  - Test d66 dice button appears and works correctly
  - Test d66 oracle tables appear in Ideas tab
  - Test rolling on d66 tables produces correct results
  - Test error messages for invalid d66 tables
  - Test d66 tables with sections, templates, and markdown
  - Verify all existing functionality still works
  - _Requirements: All_
