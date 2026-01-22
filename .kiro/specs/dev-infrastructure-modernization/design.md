# Design Document: Development Infrastructure Modernization

## Overview

This design modernizes the Solo RPG Toolkit plugin's development infrastructure by replacing Ruby-based tooling with standard JavaScript ecosystem tools, adding automated testing and CI/CD, enforcing code quality standards, and improving developer experience. The modernization maintains backward compatibility with existing functionality while bringing the project up to current standards.

The key principle is to use industry-standard tools that are familiar to JavaScript developers and integrate well with the existing TypeScript/ESBuild/Vitest stack.

## Architecture

The modernization follows a layered approach:

1. **Package Management Layer**: Migration from npm to pnpm for improved performance and disk efficiency
2. **Build & Development Layer**: Enhanced ESBuild configuration with better hot reload and bundle monitoring
3. **Code Quality Layer**: Prettier for formatting, enhanced ESLint configuration, stricter TypeScript
4. **Testing Layer**: Expanded Vitest coverage with coverage reporting
5. **CI/CD Layer**: GitHub Actions workflows for automated testing, validation, and releases
6. **Documentation Layer**: Comprehensive guides for contributors and maintainers
7. **Tooling Configuration Layer**: VS Code workspace settings, EditorConfig, and other developer tools

## Components and Interfaces

### 1. Package Manager Migration (pnpm)

**Location**: Root directory

**Files**:

- `.npmrc` - Enforces pnpm usage
- `pnpm-lock.yaml` - Replaces package-lock.json
- `package.json` - Updated scripts to use pnpm

**Configuration**:

```ini
# .npmrc
engine-strict=true
auto-install-peers=true
```

**Migration Strategy**:

1. Remove `package-lock.json` and `node_modules`
2. Add `.npmrc` to enforce pnpm
3. Run `pnpm install` to generate `pnpm-lock.yaml`
4. Update all documentation references from npm to pnpm
5. Update CI workflows to use pnpm

### 2. Code Formatting (Prettier)

**Location**: Root directory

**Files**:

- `.prettierrc.json` - Prettier configuration
- `.prettierignore` - Files to exclude from formatting

**Configuration**:

```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": false,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "arrowParens": "always",
  "endOfLine": "lf"
}
```

**Integration Points**:

- VS Code: Format on save
- CI: Verify formatting in PR checks
- Scripts: `pnpm format` and `pnpm format:check`

### 3. Enhanced Linting (ESLint)

**Location**: `eslint.config.mjs` (existing file, enhanced)

**Enhancements**:

- Add Prettier integration to avoid conflicts
- Add import sorting rules
- Add unused imports detection
- Add consistent return rules
- Add no-console warnings (except for build scripts)

**New Configuration**:

```javascript
import eslintPluginPrettier from "eslint-plugin-prettier";
import eslintConfigPrettier from "eslint-config-prettier";

export default [
  // ... existing config
  eslintConfigPrettier,
  {
    plugins: {
      prettier: eslintPluginPrettier,
    },
    rules: {
      "prettier/prettier": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "@typescript-eslint/consistent-return": "error",
      "@typescript-eslint/no-unused-imports": "error",
    },
  },
];
```

### 4. Stricter TypeScript Configuration

**Location**: `tsconfig.json` (existing file, enhanced)

**Enhancements**:

```json
{
  "compilerOptions": {
    // Existing settings...
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true
  }
}
```

**Migration Strategy**:

- Enable one strict flag at a time
- Fix errors incrementally
- Document common patterns for fixing errors
- Use `// @ts-expect-error` sparingly with explanations

### 5. Version Management (npm version + scripts)

**Location**: `scripts/` directory (new)

**Files**:

- `scripts/sync-version.js` - Syncs version between package.json and manifest.json
- `scripts/validate-manifest.js` - Validates manifest.json against Obsidian schema

**Implementation**:

```javascript
// scripts/sync-version.js
import fs from "fs";
import path from "path";

const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
const manifestPath = "manifest.json";
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

if (manifest.version !== packageJson.version) {
  manifest.version = packageJson.version;
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`✓ Synced manifest.json to version ${packageJson.version}`);
}
```

**package.json scripts**:

```json
{
  "scripts": {
    "version": "node scripts/sync-version.js && git add manifest.json"
  }
}
```

**Workflow**:

1. Developer runs `pnpm version patch|minor|major`
2. npm updates package.json version
3. `version` script syncs to manifest.json
4. Both files are committed together
5. Developer pushes tag to trigger release

### 6. CI/CD Pipeline (GitHub Actions)

**Location**: `.github/workflows/`

**Files**:

- `ci.yml` - PR validation workflow
- `release.yml` - Release automation (enhanced existing)
- `dependency-update.yml` - Automated dependency updates

#### CI Workflow (`ci.yml`)

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v3
        with:
          version: 8

      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "pnpm"

      - run: pnpm install --frozen-lockfile

      - name: Type check
        run: pnpm run typecheck

      - name: Lint
        run: pnpm run lint

      - name: Format check
        run: pnpm run format:check

      - name: Test
        run: pnpm test

      - name: Build
        run: pnpm run build

      - name: Bundle size check
        run: pnpm run size

  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v3
        with:
          version: 8

      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "pnpm"

      - run: pnpm install --frozen-lockfile

      - name: Security audit
        run: pnpm audit --audit-level=high

  commitlint:
    runs-on: ubuntu-latest
    if: github.event_name == 'pull_request'
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - uses: wagoid/commitlint-github-action@v5
```

#### Enhanced Release Workflow (`release.yml`)

```yaml
name: Release

on:
  push:
    tags:
      - "*"

jobs:
  release:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v3
        with:
          version: 8

      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "pnpm"

      - run: pnpm install --frozen-lockfile

      - name: Build
        run: pnpm run build

      - name: Package
        run: pnpm run deploy

      - name: Create release
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          tag="${GITHUB_REF#refs/tags/}"
          cd dist
          zip solo-rpg-toolkit.zip solo-rpg-toolkit/*

          gh release create "$tag" \
            --title="$tag" \
            --generate-notes \
            solo-rpg-toolkit.zip \
            solo-rpg-toolkit/main.js \
            solo-rpg-toolkit/manifest.json \
            solo-rpg-toolkit/styles.css
```

#### Dependency Update Workflow (`dependency-update.yml`)

```yaml
name: Dependency Updates

on:
  schedule:
    - cron: "0 0 * * 1" # Weekly on Monday
  workflow_dispatch:

jobs:
  update:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v3
        with:
          version: 8

      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "pnpm"

      - name: Update dependencies
        run: pnpm update --latest

      - name: Create Pull Request
        uses: peter-evans/create-pull-request@v5
        with:
          commit-message: "chore: update dependencies"
          title: "chore: update dependencies"
          body: "Automated dependency updates"
          branch: "chore/dependency-updates"
```

### 7. Bundle Size Monitoring

**Location**: `scripts/check-bundle-size.js`

**Implementation**:

```javascript
import fs from "fs";
import path from "path";

const BUNDLE_SIZE_LIMIT = 500 * 1024; // 500KB
const WARN_THRESHOLD = 0.1; // Warn if 10% increase

function getFileSize(filePath) {
  const stats = fs.statSync(filePath);
  return stats.size;
}

function formatSize(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

const mainJsSize = getFileSize("dist/main.js");
const stylesSize = getFileSize("dist/styles.css");
const totalSize = mainJsSize + stylesSize;

console.log("Bundle Sizes:");
console.log(`  main.js: ${formatSize(mainJsSize)}`);
console.log(`  styles.css: ${formatSize(stylesSize)}`);
console.log(`  Total: ${formatSize(totalSize)}`);

if (totalSize > BUNDLE_SIZE_LIMIT) {
  console.error(`❌ Bundle size exceeds limit of ${formatSize(BUNDLE_SIZE_LIMIT)}`);
  process.exit(1);
}

// Check for size increase (if previous build exists)
const sizeCachePath = ".bundle-size-cache.json";
if (fs.existsSync(sizeCachePath)) {
  const previousSizes = JSON.parse(fs.readFileSync(sizeCachePath, "utf8"));
  const increase = (totalSize - previousSizes.total) / previousSizes.total;

  if (increase > WARN_THRESHOLD) {
    console.warn(`⚠️  Bundle size increased by ${(increase * 100).toFixed(1)}%`);
  }
}

// Save current sizes
fs.writeFileSync(
  sizeCachePath,
  JSON.stringify(
    {
      mainJs: mainJsSize,
      styles: stylesSize,
      total: totalSize,
      timestamp: new Date().toISOString(),
    },
    null,
    2
  )
);

console.log("✓ Bundle size check passed");
```

### 8. Enhanced Hot Reload

**Location**: `esbuild.config.mjs` (existing file, enhanced)

**Enhancements**:

- Add file watching with debouncing
- Add error recovery
- Add build notifications
- Improve test vault deployment

**Enhanced Configuration**:

```javascript
// Add to existing config
const context = await esbuild.context({
  // ... existing config
  plugins: [
    sassPlugin(),
    {
      name: "watch-plugin",
      setup(build) {
        let buildCount = 0;

        build.onStart(() => {
          buildCount++;
          console.log(`\n[${new Date().toLocaleTimeString()}] Build #${buildCount} started...`);
        });

        build.onEnd((result) => {
          if (result.errors.length > 0) {
            console.error(`❌ Build failed with ${result.errors.length} errors`);
            return;
          }

          console.log(`✓ Build #${buildCount} completed successfully`);

          if (deployToVault) {
            copyToTestVault();
            console.log("✓ Deployed to test vault");
          }
        });
      },
    },
  ],
});
```

### 9. Test Coverage Reporting

**Location**: `vitest.config.ts` (existing file, enhanced)

**Enhancements**:

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: ["node_modules/", "test/", "dist/", "**/*.test.ts", "**/*.config.*"],
      thresholds: {
        lines: 60,
        functions: 60,
        branches: 60,
        statements: 60,
      },
    },
  },
  resolve: {
    alias: {
      obsidian: new URL("./test/mocks/obsidian.ts", import.meta.url).pathname,
    },
  },
});
```

### 10. Conventional Commits

**Location**: Root directory

**Files**:

- `.commitlintrc.json` - Commitlint configuration
- `COMMIT_CONVENTION.md` - Commit message guide

**Configuration**:

```json
{
  "extends": ["@commitlint/config-conventional"],
  "rules": {
    "type-enum": [
      2,
      "always",
      ["feat", "fix", "docs", "style", "refactor", "test", "chore", "perf", "ci", "build"]
    ],
    "scope-enum": [
      2,
      "always",
      ["dice", "deck", "oracle", "inline", "settings", "build", "ci", "deps"]
    ]
  }
}
```

### 11. VS Code Workspace Configuration

**Location**: `.vscode/`

**Files**:

- `settings.json` - Workspace settings
- `extensions.json` - Recommended extensions
- `launch.json` - Debug configuration

**settings.json**:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "files.exclude": {
    "node_modules": true,
    "dist": true,
    ".bundle-size-cache.json": true
  },
  "search.exclude": {
    "node_modules": true,
    "dist": true,
    "pnpm-lock.yaml": true
  }
}
```

**extensions.json**:

```json
{
  "recommendations": [
    "esbenp.prettier-vscode",
    "dbaeumer.vscode-eslint",
    "editorconfig.editorconfig",
    "vitest.explorer"
  ]
}
```

### 12. EditorConfig

**Location**: `.editorconfig`

**Configuration**:

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true

[*.{js,mjs,ts,json,yml,yaml}]
indent_style = space
indent_size = 2

[*.md]
trim_trailing_whitespace = false

[pnpm-lock.yaml]
indent_style = space
indent_size = 2
```

### 13. Documentation

**Location**: Root directory and `docs/`

**Files**:

- `CONTRIBUTING.md` - Contribution guide
- `ARCHITECTURE.md` - Architecture documentation
- `docs/DEVELOPMENT.md` - Development workflow guide

**CONTRIBUTING.md Structure**:

1. Getting Started
   - Prerequisites (Node 20+, pnpm)
   - Installation steps
   - Running the dev server
2. Development Workflow
   - Making changes
   - Running tests
   - Commit message format
   - Creating pull requests
3. Code Style
   - TypeScript guidelines
   - Formatting rules
   - Linting rules
4. Testing
   - Writing unit tests
   - Writing property-based tests
   - Running tests
5. Release Process
   - Version bumping
   - Creating releases

**ARCHITECTURE.md Structure**:

1. Project Structure
   - Directory layout
   - Module organization
2. Core Systems
   - Inline elements system
   - Custom table parser
   - Dice rolling system
   - Deck management
3. Build System
   - ESBuild configuration
   - Asset handling
   - Development vs production builds
4. Plugin Integration
   - Obsidian API usage
   - Settings management
   - View lifecycle

## Data Models

### Version Sync Model

```typescript
interface VersionInfo {
  version: string;
  minAppVersion: string;
}

interface PackageJson {
  version: string;
  // ... other fields
}

interface ManifestJson extends VersionInfo {
  id: string;
  name: string;
  author: string;
  // ... other fields
}
```

### Bundle Size Model

```typescript
interface BundleSizeInfo {
  mainJs: number;
  styles: number;
  total: number;
  timestamp: string;
}

interface BundleSizeThresholds {
  limit: number;
  warnThreshold: number;
}
```

### CI Status Model

```typescript
interface CICheck {
  name: string;
  status: "pending" | "success" | "failure";
  message?: string;
}

interface CIResult {
  checks: CICheck[];
  overallStatus: "pending" | "success" | "failure";
}
```

## Error Handling

### Build Errors

**Strategy**: Fail fast with clear error messages

```javascript
// In build scripts
try {
  await build();
} catch (error) {
  console.error("❌ Build failed:");
  console.error(error.message);
  if (error.errors) {
    error.errors.forEach((err) => {
      console.error(`  ${err.location.file}:${err.location.line} - ${err.text}`);
    });
  }
  process.exit(1);
}
```

### CI Failures

**Strategy**: Provide actionable feedback

- Type errors: Show file and line number
- Lint errors: Show rule name and fix suggestion
- Test failures: Show test name and assertion details
- Format errors: Show which files need formatting

### Version Sync Errors

**Strategy**: Prevent commits with mismatched versions

```javascript
// In sync-version.js
if (!fs.existsSync("manifest.json")) {
  console.error("❌ manifest.json not found");
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));

if (!manifest.version || !packageJson.version) {
  console.error("❌ Version field missing in manifest.json or package.json");
  process.exit(1);
}
```

## Testing Strategy

### Unit Testing

**Scope**: Utility functions, parsers, data transformations

**Approach**:

- Test pure functions with various inputs
- Test edge cases (empty strings, null, undefined)
- Test error conditions

**Example**:

```typescript
describe("dice utilities", () => {
  it("should roll d66 values correctly", () => {
    const result = rollD66();
    expect(result).toBeGreaterThanOrEqual(11);
    expect(result).toBeLessThanOrEqual(66);
    // Verify both digits are 1-6
    const tens = Math.floor(result / 10);
    const ones = result % 10;
    expect(tens).toBeGreaterThanOrEqual(1);
    expect(tens).toBeLessThanOrEqual(6);
    expect(ones).toBeGreaterThanOrEqual(1);
    expect(ones).toBeLessThanOrEqual(6);
  });
});
```

### Property-Based Testing

**Scope**: Parsers, generators, complex transformations

**Approach**:

- Use fast-check for property-based tests
- Test invariants that should hold for all inputs
- Test round-trip properties (parse/unparse)

**Example**:

```typescript
describe("table parser properties", () => {
  it("should preserve entry count for valid d66 tables", () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1 }), { minLength: 36, maxLength: 36 }),
        (entries) => {
          const content = entries.join("\n");
          const result = parseFileContent(content, settings, "test-d66.md");
          expect(result.values.DEFAULT.length).toBe(36);
        }
      )
    );
  });
});
```

### Integration Testing

**Scope**: Component interactions, plugin lifecycle

**Approach**:

- Mock Obsidian API
- Test view creation and destruction
- Test settings persistence
- Test command registration

### Coverage Goals

- **Utilities**: 80%+ coverage
- **Parsers**: 90%+ coverage (critical path)
- **Views**: 60%+ coverage (UI code harder to test)
- **Overall**: 70%+ coverage

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Version synchronization

_For any_ version update operation, the version in package.json and manifest.json should always match after the operation completes.

**Validates: Requirements 1.1, 1.2**

### Property 2: Format idempotence

_For any_ source file, running Prettier twice should produce the same output as running it once.

**Validates: Requirements 2.1**

### Property 3: Lint rule consistency

_For any_ source file that passes linting, modifying it to violate a rule should cause linting to fail.

**Validates: Requirements 2.3**

### Property 4: CI determinism

_For any_ commit, running CI checks multiple times should produce the same result (pass or fail).

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**

### Property 5: Type safety preservation

_For any_ code that compiles with strict TypeScript settings, it should also compile with less strict settings.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**

### Property 6: Bundle size monotonicity

_For any_ build, if no source files changed, the bundle size should remain the same.

**Validates: Requirements 7.1, 7.2, 7.3**

### Property 7: Hot reload consistency

_For any_ source file change during development, the rebuilt plugin should have the same behavior as a fresh build.

**Validates: Requirements 8.1, 8.2**

### Property 8: Test coverage non-regression

_For any_ code change, test coverage should not decrease unless tests are explicitly removed.

**Validates: Requirements 9.1, 9.3**

### Property 9: Commit message validity

_For any_ commit message following conventional commit format, it should be parseable into type, scope, and description.

**Validates: Requirements 12.1, 12.2, 12.3**

### Property 10: Dependency security

_For any_ dependency update, if it introduces a high-severity vulnerability, CI should fail.

**Validates: Requirements 13.1, 13.2**

## Implementation Details

### Migration Order

1. **Phase 1: Package Manager** (Low risk)
   - Switch to pnpm
   - Update documentation
   - Update CI

2. **Phase 2: Code Quality** (Medium risk)
   - Add Prettier
   - Enhance ESLint
   - Add EditorConfig
   - Format entire codebase

3. **Phase 3: TypeScript Strictness** (High risk)
   - Enable strict flags one at a time
   - Fix errors incrementally
   - Document patterns

4. **Phase 4: Tooling** (Low risk)
   - Replace Ruby scripts
   - Add bundle size monitoring
   - Enhance hot reload
   - Add VS Code config

5. **Phase 5: CI/CD** (Medium risk)
   - Add CI workflow
   - Enhance release workflow
   - Add dependency updates
   - Add commitlint

6. **Phase 6: Documentation** (Low risk)
   - Write CONTRIBUTING.md
   - Write ARCHITECTURE.md
   - Update README.md

### Rollback Strategy

Each phase should be implemented in a separate PR that can be reverted if issues arise:

- **Phase 1**: Revert pnpm, restore npm
- **Phase 2**: Revert formatting commits
- **Phase 3**: Disable strict TypeScript flags
- **Phase 4**: Restore Ruby scripts temporarily
- **Phase 5**: Disable CI workflows
- **Phase 6**: Remove documentation (no functional impact)

### Breaking Changes

**None expected** - This is purely infrastructure modernization. The plugin's functionality remains unchanged.

### Compatibility

- **Node**: Require Node 20+ (current LTS)
- **pnpm**: Require pnpm 8+
- **Obsidian**: No changes to minimum version
- **TypeScript**: Upgrade to 5.9+ (already on 5.9.3)

## Performance Considerations

### Build Performance

- **pnpm**: 2-3x faster installs than npm
- **ESBuild**: Already fast, no changes needed
- **Vitest**: Fast test execution, coverage adds ~10% overhead

### CI Performance

- **Caching**: Use pnpm cache in GitHub Actions
- **Parallel jobs**: Run tests, lint, and type-check in parallel
- **Incremental builds**: Only rebuild changed files

### Bundle Size

- **Current**: ~300KB total (estimated)
- **Target**: Keep under 500KB
- **Monitoring**: Track size changes in CI

## Security Considerations

### Dependency Security

- **pnpm audit**: Run on every CI build
- **Dependabot**: Automated security updates
- **High-severity**: Block merges
- **Medium-severity**: Warn but allow

### Secret Management

- **GitHub tokens**: Use built-in GITHUB_TOKEN
- **No additional secrets**: All operations use GitHub's built-in auth

### Code Security

- **No eval**: Already avoided in codebase
- **Input validation**: Existing validation remains
- **XSS prevention**: Obsidian handles sanitization

## Backward Compatibility

**100% backward compatible** - No changes to:

- Plugin functionality
- User settings
- File formats
- Obsidian API usage

**Developer workflow changes**:

- Use `pnpm` instead of `npm`
- Follow conventional commit format
- Run `pnpm format` before committing
- Wait for CI checks on PRs

## Future Enhancements

Potential future improvements not included in this design:

1. **Automated changelog generation** from conventional commits
2. **Semantic release** for fully automated versioning
3. **Visual regression testing** for UI components
4. **Performance benchmarking** in CI
5. **Automated dependency updates** with auto-merge for passing tests
6. **Code coverage badges** in README
7. **Storybook** for component development
8. **E2E testing** with Playwright

These can be added incrementally after the core modernization is complete.
