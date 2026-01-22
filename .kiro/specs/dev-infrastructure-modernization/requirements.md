# Requirements Document

## Introduction

This document specifies requirements for modernizing the development infrastructure of the Solo RPG Toolkit Obsidian plugin. The project was forked from another repository and currently uses outdated tooling (Ruby scripts for versioning/releases, Node 16 target, minimal testing). This modernization will bring the project up to current JavaScript ecosystem standards and Obsidian plugin best practices while maintaining backward compatibility with existing functionality.

## Glossary

- **CI/CD**: Continuous Integration/Continuous Deployment - automated testing and release processes
- **Conventional Commits**: A specification for commit messages that enables automated changelog generation
- **Semantic Versioning**: Version numbering scheme (MAJOR.MINOR.PATCH) based on the type of changes
- **ESLint**: JavaScript/TypeScript linting tool for code quality
- **Prettier**: Opinionated code formatter for consistent style
- **GitHub Actions**: GitHub's CI/CD platform for automating workflows
- **Obsidian Plugin**: An extension for the Obsidian note-taking application
- **Manifest**: The manifest.json file that describes an Obsidian plugin's metadata
- **Bundle Size**: The total size of compiled JavaScript/CSS files
- **Type Safety**: TypeScript's ability to catch type errors at compile time
- **Hot Reload**: Automatic plugin reload in Obsidian when source files change during development

## Requirements

### Requirement 1

**User Story:** As a developer, I want to use standard JavaScript tooling for version management and releases, so that I don't need Ruby installed and can use familiar pnpm workflows.

#### Acceptance Criteria

1. WHEN a developer runs `pnpm version patch|minor|major` THEN the System SHALL update both package.json and manifest.json version fields
2. WHEN version numbers are updated THEN the System SHALL ensure package.json and manifest.json versions remain synchronized
3. WHEN a developer creates a git tag THEN the System SHALL trigger an automated release build
4. WHEN the release build completes THEN the System SHALL create a GitHub release with plugin artifacts
5. WHEN the release is created THEN the System SHALL include main.js, styles.css, and manifest.json as release assets

### Requirement 2

**User Story:** As a developer, I want automated code formatting and linting, so that code style remains consistent across the project without manual intervention.

#### Acceptance Criteria

1. WHEN a developer runs `pnpm format` THEN the System SHALL format all source files using Prettier
2. WHEN a developer runs `pnpm format:check` THEN the System SHALL verify all files are properly formatted without modifying them
3. WHEN a developer runs `pnpm lint` THEN the System SHALL check for code quality issues using ESLint
4. WHEN a developer runs `pnpm lint:fix` THEN the System SHALL automatically fix auto-fixable ESLint issues
5. WHEN formatting or linting rules are violated THEN the System SHALL provide clear error messages indicating the file and line number

### Requirement 3

**User Story:** As a developer, I want a CI/CD pipeline that automatically tests and validates changes, so that bugs are caught before merging to main.

#### Acceptance Criteria

1. WHEN a pull request is opened THEN the CI System SHALL run all tests automatically
2. WHEN a pull request is opened THEN the CI System SHALL verify TypeScript compilation succeeds
3. WHEN a pull request is opened THEN the CI System SHALL verify code formatting is correct
4. WHEN a pull request is opened THEN the CI System SHALL verify linting passes
5. WHEN a pull request is opened THEN the CI System SHALL verify the plugin builds successfully
6. WHEN any CI check fails THEN the CI System SHALL block the pull request from merging
7. WHEN all CI checks pass THEN the CI System SHALL mark the pull request as ready to merge

### Requirement 4

**User Story:** As a developer, I want stricter TypeScript configuration, so that more bugs are caught at compile time.

#### Acceptance Criteria

1. WHEN TypeScript compiles the code THEN the Compiler SHALL enforce strict null checks
2. WHEN TypeScript compiles the code THEN the Compiler SHALL enforce no implicit any types
3. WHEN TypeScript compiles the code THEN the Compiler SHALL enforce no unchecked indexed access
4. WHEN TypeScript compiles the code THEN the Compiler SHALL enforce strict function types
5. WHEN TypeScript compiles the code THEN the Compiler SHALL enforce no unused locals and parameters
6. WHEN TypeScript configuration changes THEN the System SHALL provide clear migration guidance for fixing new errors

### Requirement 5

**User Story:** As a developer, I want comprehensive project documentation, so that new contributors can quickly understand the codebase and development workflow.

#### Acceptance Criteria

1. WHEN a developer reads CONTRIBUTING.md THEN the Document SHALL explain how to set up the development environment
2. WHEN a developer reads CONTRIBUTING.md THEN the Document SHALL explain the testing workflow
3. WHEN a developer reads CONTRIBUTING.md THEN the Document SHALL explain the commit message format
4. WHEN a developer reads CONTRIBUTING.md THEN the Document SHALL explain the pull request process
5. WHEN a developer reads ARCHITECTURE.md THEN the Document SHALL explain the codebase structure and key design patterns
6. WHEN a developer reads ARCHITECTURE.md THEN the Document SHALL explain how inline elements work
7. WHEN a developer reads ARCHITECTURE.md THEN the Document SHALL explain how the custom table system works

### Requirement 6

**User Story:** As a developer, I want automated dependency updates, so that the project stays current with security patches and new features.

#### Acceptance Criteria

1. WHEN a dependency has a security update THEN the System SHALL create a pull request automatically
2. WHEN a dependency has a minor version update THEN the System SHALL create a pull request automatically
3. WHEN a dependency update PR is created THEN the System SHALL run all CI checks automatically
4. WHEN a dependency update PR passes all checks THEN the System SHALL indicate it is safe to merge
5. WHEN multiple dependency updates are available THEN the System SHALL group related updates into single PRs

### Requirement 7

**User Story:** As a developer, I want bundle size monitoring, so that I can ensure the plugin remains performant and doesn't bloat over time.

#### Acceptance Criteria

1. WHEN the plugin is built THEN the Build System SHALL report the size of main.js
2. WHEN the plugin is built THEN the Build System SHALL report the size of styles.css
3. WHEN the plugin is built THEN the Build System SHALL report the total bundle size
4. WHEN bundle size increases significantly THEN the Build System SHALL warn the developer
5. WHEN bundle size is reported THEN the Build System SHALL compare it to the previous build

### Requirement 8

**User Story:** As a developer, I want improved hot reload during development, so that I can see changes immediately without manually reloading Obsidian.

#### Acceptance Criteria

1. WHEN source files change during dev mode THEN the System SHALL rebuild the plugin automatically
2. WHEN the plugin rebuilds THEN the System SHALL copy files to the test vault automatically
3. WHEN files are copied to the test vault THEN the System SHALL trigger Obsidian to reload the plugin
4. WHEN the reload completes THEN the System SHALL preserve the current Obsidian view state
5. WHEN build errors occur THEN the System SHALL display clear error messages without crashing the dev server

### Requirement 9

**User Story:** As a developer, I want expanded test coverage, so that I can refactor with confidence and catch regressions early.

#### Acceptance Criteria

1. WHEN tests are run THEN the Test System SHALL report code coverage percentages
2. WHEN tests are run THEN the Test System SHALL identify untested code paths
3. WHEN coverage decreases THEN the Test System SHALL warn the developer
4. WHEN new features are added THEN the Test System SHALL require corresponding tests
5. WHEN tests fail THEN the Test System SHALL provide clear failure messages with context

### Requirement 10

**User Story:** As a developer, I want Obsidian-specific best practices enforced, so that the plugin integrates well with the Obsidian ecosystem.

#### Acceptance Criteria

1. WHEN the manifest is modified THEN the System SHALL validate it against Obsidian's schema
2. WHEN the plugin loads THEN the System SHALL handle errors gracefully without crashing Obsidian
3. WHEN the plugin renders UI THEN the System SHALL follow Obsidian's styling conventions
4. WHEN the plugin adds commands THEN the System SHALL follow Obsidian's command naming conventions
5. WHEN the plugin uses settings THEN the System SHALL validate setting values before saving

### Requirement 11

**User Story:** As a developer, I want VS Code workspace configuration, so that all developers have consistent editor settings and extensions.

#### Acceptance Criteria

1. WHEN a developer opens the project in VS Code THEN the Editor SHALL recommend installing required extensions
2. WHEN a developer opens the project in VS Code THEN the Editor SHALL use the project's formatting settings
3. WHEN a developer opens the project in VS Code THEN the Editor SHALL use the project's TypeScript version
4. WHEN a developer saves a file THEN the Editor SHALL format it automatically
5. WHEN a developer opens the project in VS Code THEN the Editor SHALL configure debugging for the test vault

### Requirement 12

**User Story:** As a developer, I want conventional commit enforcement, so that commit messages are consistent and enable automated changelog generation.

#### Acceptance Criteria

1. WHEN a commit message is created THEN the System SHALL validate it follows conventional commit format
2. WHEN a commit message is invalid THEN the System SHALL provide examples of valid formats
3. WHEN commits are made THEN the System SHALL support types: feat, fix, docs, style, refactor, test, chore
4. WHEN a breaking change is made THEN the Commit SHALL include BREAKING CHANGE in the footer
5. WHEN commits are analyzed THEN the System SHALL generate a changelog automatically

### Requirement 13

**User Story:** As a developer, I want security scanning integrated into CI, so that vulnerabilities are detected before they reach production.

#### Acceptance Criteria

1. WHEN CI runs THEN the System SHALL scan dependencies for known vulnerabilities
2. WHEN high-severity vulnerabilities are found THEN the System SHALL fail the CI build
3. WHEN medium-severity vulnerabilities are found THEN the System SHALL warn but not fail the build
4. WHEN vulnerabilities are found THEN the System SHALL provide remediation guidance
5. WHEN dependencies are updated THEN the System SHALL re-scan for vulnerabilities

### Requirement 14

**User Story:** As a developer, I want to use pnpm as the package manager, so that I benefit from faster installs, better disk space efficiency, and stricter dependency management.

#### Acceptance Criteria

1. WHEN a developer runs `pnpm install` THEN the System SHALL install dependencies using pnpm's efficient storage
2. WHEN dependencies are installed THEN the System SHALL create a pnpm-lock.yaml file
3. WHEN the project is cloned THEN the System SHALL include a .npmrc file that enforces pnpm usage
4. WHEN npm or yarn commands are run THEN the System SHALL warn the developer to use pnpm instead
5. WHEN CI runs THEN the CI System SHALL use pnpm for dependency installation
6. WHEN scripts are run THEN the System SHALL use pnpm run instead of npm run

### Requirement 15

**User Story:** As a developer, I want EditorConfig support, so that basic formatting is consistent across all editors and IDEs.

#### Acceptance Criteria

1. WHEN a developer opens a file THEN the Editor SHALL use the project's indentation settings
2. WHEN a developer opens a file THEN the Editor SHALL use the project's line ending settings
3. WHEN a developer opens a file THEN the Editor SHALL use the project's charset settings
4. WHEN a developer opens a file THEN the Editor SHALL trim trailing whitespace on save
5. WHEN a developer opens a file THEN the Editor SHALL ensure files end with a newline
