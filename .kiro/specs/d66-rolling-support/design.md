# Design Document: d66 Rolling Support

## Overview

This design adds d66 rolling support to the Solo Toolkit Obsidian plugin. The d66 format is a tabletop RPG convention where two six-sided dice are rolled, with the first die representing the tens digit and the second representing the ones digit, producing values from 11 to 66.

The implementation will extend both the custom oracle system (word tables) and the dice rolling interface. For oracle tables, d66 support will be triggered by including "d66" in the filename. D66 tables will be discovered in the same configurable folder path (customTableRoot setting, default: "Tables") as regular oracle tables, ensuring consistent behavior with existing functionality.

For the dice interface, a new d66 button will be added alongside existing dice types.

Additionally, a test vault will be created to streamline development and testing workflows.

## Architecture

The implementation follows the existing plugin architecture:

1. **Parser Layer** (`src/view/word/parser.ts`): Extended to detect d66 tables and validate entry counts
2. **Oracle Generation Layer** (`src/view/word/customdict.ts`): Modified to handle d66 rolling logic
3. **Dice Rolling Layer** (`src/view/dice/dice.ts`): Extended to support d66 as a new dice type
4. **View Layer** (`src/view/word/view.ts`, `src/view/dice/view.ts`): Updated to display d66 results appropriately
5. **Build System** (`esbuild.config.mjs`, `package.json`): Modified to deploy to test vault

## Components and Interfaces

### 1. d66 Detection and Validation (Parser)

**Location**: `src/view/word/parser.ts`

The parser will be extended to detect d66 tables by checking if the filename contains "d66" (case-insensitive). When detected, it will validate that exactly 36 entries exist.

```typescript
interface D66ValidationResult {
  isD66Table: boolean;
  isValid: boolean;
  entryCount: number;
  errorMessage?: string;
}
```

### 2. d66 Rolling Logic (Utils)

**Location**: `src/utils/dice.ts`

A new utility function will generate d66 results:

```typescript
// Rolls 2d6 and combines as tens/ones digits
function rollD66(): number {
  const tens = roll(6);
  const ones = roll(6);
  return tens * 10 + ones;
}
```

### 3. Custom Dictionary d66 Support

**Location**: `src/view/word/customdict.ts`

The `CustomDict` class will be extended to:

- Store d66 validation state
- Use d66 rolling logic when appropriate
- Map d66 results (11-66) to array indices (0-35)

```typescript
class CustomDict {
  private isD66Table: boolean = false;
  private d66ValidationError?: string;

  // Maps d66 result (11-66) to array index (0-35)
  private d66ToIndex(d66Value: number): number {
    const tens = Math.floor(d66Value / 10);
    const ones = d66Value % 10;
    return (tens - 1) * 6 + (ones - 1);
  }
}
```

### 4. Dice View d66 Support

**Location**: `src/view/dice/dice.ts`

A new dice type "d66" will be added to the existing dice system:

```typescript
class Dice {
  constructor(private view: DiceView, private type: string) {
    // ...
    case "d66":
      this.min = 11;
      this.max = 66;
      break;
  }

  // Override random generation for d66
  private rollValue(): number {
    if (this.type === "d66") {
      return rollD66();
    }
    return random(this.min, this.max);
  }
}
```

### 5. Icon Registration

**Location**: `src/icons/dice.ts`

A new d66 icon will be added to the icon registry following the existing pattern for dice icons.

## Data Models

### D66 Table Structure

D66 tables are markdown files with exactly 36 entries (excluding blank lines, section headers, and frontmatter). The filename must contain "d66" (case-insensitive).

**Example 1: Simple entries (exactly 36 lines)**

```markdown
Wandering merchant
Abandoned campsite
Wild animal tracks
...
(36 total entries)
```

**Example 2: Numbered entries (optional, exactly 36 lines)**

```markdown
11. The old mill is haunted
12. Bandits on the north road
13. Strange lights in the forest
    ...
14. The king is secretly ill
```

**Example 3: With sections (36 entries + section headers)**

```markdown
# Urban

Market day festival
Guard patrol
...
(18 entries)

# Wilderness

Sudden storm
Animal migration
...
(18 entries)
```

### D66 Result Mapping

The d66 value maps to array indices as follows:

- d66 result 11 → index 0
- d66 result 12 → index 1
- ...
- d66 result 16 → index 5
- d66 result 21 → index 6
- ...
- d66 result 66 → index 35

Formula: `index = (tens - 1) * 6 + (ones - 1)`

## Error Handling

### Oracle Table Validation Errors

When a d66 table has an incorrect number of entries:

1. **Detection**: Parser identifies "d66" in filename
2. **Validation**: Parser counts entries (excluding headers, blank lines, frontmatter)
3. **Error Storage**: Validation error message stored in `CustomDict`
4. **User Feedback**: When button clicked, error displayed instead of rolling

Error message format:

```
d66 table requires exactly 36 entries, found {count}
```

### Dice Rolling Edge Cases

The d66 dice roller generates values in the range 11-66, skipping invalid combinations (17-20, 27-30, etc.). This is handled naturally by the `rollD66()` function which only generates valid d66 results.

### Missing Icon Fallback

If the d66 icon fails to load, the button will display with a text label "d66" as fallback.

## Testing Strategy

### Unit Testing

We will use a minimal unit testing approach focused on core logic:

1. **d66 Rolling Logic**
   - Test `rollD66()` generates values in range 11-66
   - Test `rollD66()` never generates invalid values (17-20, 27-30, etc.)
   - Test `d66ToIndex()` correctly maps all valid d66 values to indices 0-35

2. **Parser Validation**
   - Test d66 detection with various filename patterns
   - Test validation accepts exactly 36 entries
   - Test validation rejects tables with fewer/more entries

3. **Entry Number Parsing** (optional feature)
   - Test parser recognizes d66 numbers at start of lines
   - Test parser handles entries without numbers

### Property-Based Testing

We will use [fast-check](https://fast-check.dev/) for property-based testing in TypeScript.

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: d66 filename detection

_For any_ filename, if it contains "d66" (case-insensitive), then the parser should identify it as a d66 table; otherwise it should not.

**Validates: Requirements 1.1**

### Property 2: d66 roll validity

_For any_ d66 roll result, the value should be in the range 11-66 and both digits should be in the range 1-6 (no digits 0, 7, 8, or 9).

**Validates: Requirements 1.2, 3.2**

### Property 3: d66 index mapping bijection

_For any_ valid d66 value (11-66), mapping it to an array index (0-35) and back should produce the original d66 value.

**Validates: Requirements 1.2**

### Property 4: d66 table validation

_For any_ table identified as d66, validation should pass if and only if the table contains exactly 36 entries.

**Validates: Requirements 1.3, 1.4, 1.5**

### Property 5: Invalid d66 table error display

_For any_ invalid d66 table, attempting to roll should display an error message instead of a result.

**Validates: Requirements 1.6**

### Property 6: d66 result display format

_For any_ d66 oracle roll, the displayed result should contain both the numeric d66 value and the corresponding table entry text.

**Validates: Requirements 2.1, 2.3**

### Property 7: d66 clipboard content

_For any_ d66 oracle result copied to clipboard, the clipboard content should include the numeric d66 value.

**Validates: Requirements 2.2**

### Property 8: d66 dice display format

_For any_ d66 dice roll, the displayed value should be a two-digit number in the range 11-66.

**Validates: Requirements 3.3**

### Property 9: d66 dice clipboard consistency

_For any_ d66 dice result, copying to clipboard should follow the same format rules as other dice types (respecting the diceClipboardMode setting).

**Validates: Requirements 3.4**

### Property 10: d66 dice color coding

_For any_ d66 dice roll with modifier keys, the result should display with the same color coding as other dice types for the same modifier key combination.

**Validates: Requirements 3.5**

### Property 11: d66 section organization

_For any_ d66 table with section headers, the parser should organize entries by section in the same way as non-d66 tables.

**Validates: Requirements 6.1**

### Property 12: d66 template substitution

_For any_ d66 table entry containing template placeholders, the oracle system should perform substitution following the same rules as non-d66 tables.

**Validates: Requirements 6.2**

### Property 13: d66 markdown rendering

_For any_ d66 table entry containing markdown formatting, the displayed result should render the markdown correctly.

**Validates: Requirements 6.3**

### Property 14: d66 subfolder organization

_For any_ d66 table in a subfolder, the UI should create tabs and buttons following the same organization rules as non-d66 tables.

**Validates: Requirements 6.4**

### Property 15: d66 number prefix preservation

_For any_ d66 table entry starting with a valid d66 number (11-66) followed by a separator, the parser should preserve the number in the entry content.

**Validates: Requirements 7.1, 7.2**

### Property 16: d66 plain entry parsing

_For any_ d66 table entry not starting with a d66 number pattern, the parser should treat the entire line as entry content.

**Validates: Requirements 7.3**

## Implementation Details

### File Detection Pattern

The parser will use a case-insensitive regex to detect d66 in filenames:

```typescript
function isD66Filename(filename: string): boolean {
  return /d66/i.test(filename);
}
```

### Entry Counting Logic

When counting entries for validation, the parser will exclude:

- Blank lines
- Lines starting with `#` (headers)
- Frontmatter content (between `---` markers)
- Comment lines (if any)

### d66 Number Prefix Pattern

Optional d66 numbers at the start of entries will be detected with:

```typescript
function hasD66Prefix(line: string): boolean {
  return /^[1-6][1-6][\s\.\-:)]/.test(line.trim());
}
```

This matches patterns like:

- `11. Entry text`
- `23: Entry text`
- `45 - Entry text`
- `66) Entry text`

### Test Vault Structure

```
test-vault/
├── .obsidian/
│   ├── plugins/
│   │   └── solo-rpg-toolkit/
│   │       ├── main.js (copied from dist/)
│   │       ├── styles.css (copied from dist/)
│   │       └── manifest.json (copied from root)
│   └── config (minimal Obsidian config)
├── Tables/
│   ├── encounters d66.md (sample d66 table)
│   ├── rumors-d66.md (sample with numbers)
│   └── regular-table.md (non-d66 for comparison)
└── README.md (explains test vault usage)
```

### Build Script Modifications

The build script will be updated to copy files to the test vault:

```javascript
// In esbuild.config.mjs
const testVaultPath = "./test-vault/.obsidian/plugins/solo-rpg-toolkit";

// After build, copy files
fs.copyFileSync("./dist/main.js", `${testVaultPath}/main.js`);
fs.copyFileSync("./dist/styles.css", `${testVaultPath}/styles.css`);
fs.copyFileSync("./manifest.json", `${testVaultPath}/manifest.json`);
```

A new npm script will be added:

```json
"scripts": {
  "dev:vault": "node esbuild.config.mjs watch vault"
}
```

## Integration Points

### Existing Oracle Discovery

D66 tables will be discovered using the existing oracle table discovery mechanism in `src/view/word/view.ts`, which reads files from the `customTableRoot` setting (default: "Tables"). No changes are needed to the discovery logic - d66 tables will automatically appear alongside regular oracle tables.

### Parser Integration

The `parseFileContent` function in `src/view/word/parser.ts` will be extended to:

1. Accept a filename parameter
2. Detect d66 tables
3. Validate entry count for d66 tables
4. Return validation status

### CustomDict Integration

The `CustomDict` class in `src/view/word/customdict.ts` will:

1. Store d66 status and validation errors
2. Use `rollD66()` instead of `randomFrom()` for d66 tables
3. Map d66 results to array indices
4. Display errors when validation fails

### Dice View Integration

The `Dice` class in `src/view/dice/dice.ts` will:

1. Add "d66" case to the constructor
2. Override the random generation for d66 type
3. Use the same display and interaction patterns as existing dice

### Icon Integration

A new d66 icon will be added to `src/icons/dice.ts` following the SVG pattern of existing dice icons.

## Performance Considerations

- d66 detection via regex is O(n) where n is filename length (negligible)
- Entry counting is O(m) where m is number of lines (already performed during parsing)
- d66 rolling is O(1) - two random number generations
- Index mapping is O(1) - simple arithmetic

No performance degradation expected for existing functionality.

## Backward Compatibility

This feature is fully backward compatible:

- Existing tables without "d66" in filename are unaffected
- Existing dice rolling functionality unchanged
- No changes to settings or user configuration required
- Test vault is optional for development only

## Future Enhancements

Potential future improvements not included in this design:

- Support for other dice combination formats (d88, d00, etc.)
- Custom d66 mappings (non-linear distributions)
- Visual d66 dice animation
- d66 inline syntax for markdown (e.g., `{d66: table-name}`)
