# Requirements Document

## Introduction

This document specifies requirements for adding d66 rolling support to the Solo Toolkit Obsidian plugin. The d66 format is a common tabletop RPG mechanic where two six-sided dice are rolled, with the first die representing the tens digit and the second die representing the ones digit, producing results from 11 to 66. This feature will be integrated into both the custom oracle system (word/ideas tables) and the dice rolling interface.

Additionally, this specification includes requirements for a test vault to facilitate rapid development and testing of the plugin.

## Glossary

- **d66**: A dice rolling format using two six-sided dice where the first die result becomes the tens digit and the second die result becomes the ones digit (e.g., rolling 3 and 5 produces 35)
- **d66 Table**: A custom oracle table identified by having "d66" in its filename (e.g., "encounters d66.md" or "rumors-d66.md") that contains exactly 36 entries mapped to results 11-66
- **Oracle System**: The custom table rolling feature that allows users to create markdown files with lists of items and roll random results from them
- **Custom Table Root**: The configurable folder path setting (default: "Tables") where the Oracle System discovers custom oracle files
- **Dice View**: The interface component that provides buttons for rolling various dice types (d4, d6, d8, d10, d12, d20, d100, dF)
- **Custom Table**: A markdown file in the user's vault containing lists of items that can be randomly selected
- **Test Vault**: A minimal Obsidian vault configured with the plugin for development testing purposes
- **Parser**: The component that reads and interprets custom table markdown files
- **Roll Result**: The numeric or textual output generated from a dice roll or oracle query

## Requirements

### Requirement 1

**User Story:** As a solo RPG player, I want to roll on d66 tables in my custom oracle files, so that I can use the many published RPG resources that use this format.

#### Acceptance Criteria

1. WHEN a custom oracle file is named with a "d66" suffix THEN the Parser SHALL interpret the file as a d66 table format
2. WHEN rolling on a d66 table THEN the Oracle System SHALL generate two random values between 1 and 6 and combine them as tens and ones digits
3. WHEN a d66 table is parsed THEN the Parser SHALL validate that exactly 36 entries exist in the table, excluding blank lines, section headers, and frontmatter
4. WHEN a d66 table contains fewer than 36 entries THEN the Parser SHALL reject the table and display an error message indicating the expected count
5. WHEN a d66 table contains more than 36 entries THEN the Parser SHALL reject the table and display an error message indicating the expected count
6. WHEN a d66 table button is clicked and validation has failed THEN the Oracle System SHALL display the error message instead of rolling

### Requirement 2

**User Story:** As a solo RPG player, I want to see which d66 result was rolled when using d66 tables, so that I can verify the roll and reference the original source material.

#### Acceptance Criteria

1. WHEN a d66 oracle roll is displayed THEN the Roll Result SHALL include both the numeric d66 value and the corresponding table entry
2. WHEN copying a d66 oracle result to clipboard THEN the Oracle System SHALL include the d66 numeric value in the copied text
3. WHEN multiple d66 rolls are displayed THEN the Oracle System SHALL show each roll's d66 value distinctly

### Requirement 3

**User Story:** As a solo RPG player, I want a d66 button in the dice rolling interface, so that I can quickly roll d66 values for any purpose.

#### Acceptance Criteria

1. WHEN the Dice View is displayed THEN the Dice View SHALL include a d66 button alongside existing dice options
2. WHEN the d66 button is clicked THEN the Dice View SHALL generate a d66 result by rolling two six-sided dice
3. WHEN a d66 result is displayed THEN the Dice View SHALL show the combined two-digit value (11-66)
4. WHEN a d66 result is clicked THEN the Dice View SHALL copy the numeric value to clipboard following existing copy behavior
5. WHEN multiple d66 rolls are performed THEN the Dice View SHALL display all results with appropriate color coding based on modifier keys

### Requirement 4

**User Story:** As a plugin developer, I want a test vault included in the repository, so that I can quickly build and test the plugin during development.

#### Acceptance Criteria

1. WHEN the repository is cloned THEN the Test Vault SHALL exist as a directory in the repository
2. WHEN the plugin is built THEN the Test Vault SHALL contain a plugins directory configured to load the plugin
3. WHEN Obsidian opens the Test Vault THEN the Test Vault SHALL automatically load the locally built plugin
4. WHEN the Test Vault is opened THEN the Test Vault SHALL contain sample oracle files demonstrating plugin features
5. WHEN the Test Vault is opened THEN the Test Vault SHALL contain at least one sample d66 table for testing

### Requirement 5

**User Story:** As a plugin developer, I want the build process to automatically deploy to the test vault, so that I can test changes without manual file copying.

#### Acceptance Criteria

1. WHEN the build command is executed THEN the build process SHALL copy the compiled plugin files to the Test Vault plugins directory
2. WHEN the build command is executed THEN the build process SHALL copy the manifest.json file to the Test Vault plugins directory
3. WHEN the build command is executed THEN the build process SHALL copy the styles.css file to the Test Vault plugins directory
4. WHEN build output files are updated THEN the Test Vault SHALL reflect the changes after Obsidian reloads the plugin

### Requirement 6

**User Story:** As a solo RPG player, I want d66 tables to support the same features as regular tables, so that I have consistent functionality across all oracle types.

#### Acceptance Criteria

1. WHEN a d66 table is placed in the Custom Table Root folder or its subfolders THEN the Oracle System SHALL discover and display it following existing folder organization rules
2. WHEN a d66 table contains section headers THEN the Parser SHALL organize entries by section following existing section parsing rules
3. WHEN a d66 table uses templates THEN the Oracle System SHALL process template substitution following existing template rules
4. WHEN a d66 table entry contains markdown formatting THEN the Oracle System SHALL render the formatting in the result display
5. WHEN a d66 table is in a subfolder THEN the Oracle System SHALL create the appropriate tab and button following existing organization rules

### Requirement 7

**User Story:** As a solo RPG player, I want the option to include d66 numbers in my table entries, so that I can match the format of published materials.

#### Acceptance Criteria

1. WHEN a d66 table entry starts with a d66 number pattern (11-66) THEN the Parser SHALL recognize and preserve the number in the entry
2. WHEN a d66 table entry starts with a d66 number followed by a separator THEN the Parser SHALL include the number in the displayed result
3. WHEN a d66 table entry does not start with a d66 number THEN the Parser SHALL treat the entire line as the entry content
4. WHEN rolling on a d66 table with numbered entries THEN the Oracle System SHALL display the entry including its d66 number
