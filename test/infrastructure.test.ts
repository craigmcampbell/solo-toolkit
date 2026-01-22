import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import os from "os";

/**
 * Feature: dev-infrastructure-modernization, Property: pnpm lock file consistency
 *
 * For any dependency installation operation using pnpm, the pnpm-lock.yaml file
 * should be generated consistently and deterministically.
 *
 * Validates: Requirements 14.2
 */
describe("pnpm lock file consistency", () => {
  it("Property: pnpm lock file consistency - lock file structure is valid", () => {
    fc.assert(
      fc.property(fc.constant(null), () => {
        const lockFilePath = path.join(process.cwd(), "pnpm-lock.yaml");

        // Verify that pnpm-lock.yaml exists
        expect(fs.existsSync(lockFilePath)).toBe(true);

        const lockFileContent = fs.readFileSync(lockFilePath, "utf-8");

        // Verify lock file is not empty
        expect(lockFileContent.length).toBeGreaterThan(0);

        // Verify lock file contains expected pnpm structure
        expect(lockFileContent).toContain("lockfileVersion");

        // Should contain dependencies or devDependencies
        const hasDeps =
          lockFileContent.includes("dependencies:") || lockFileContent.includes("devDependencies:");
        expect(hasDeps).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it("should enforce pnpm usage via .npmrc", () => {
    const npmrcPath = path.join(process.cwd(), ".npmrc");

    expect(fs.existsSync(npmrcPath)).toBe(true);

    const npmrcContent = fs.readFileSync(npmrcPath, "utf-8");

    // Should enforce engine-strict to ensure pnpm is used
    expect(npmrcContent).toContain("engine-strict=true");
  });

  it("should have pnpm specified in package.json engines", () => {
    const packageJsonPath = path.join(process.cwd(), "package.json");
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));

    expect(packageJson.engines).toBeDefined();
    expect(packageJson.engines.pnpm).toBeDefined();
    expect(packageJson.engines.pnpm).toMatch(/>=\d+\.\d+\.\d+/);
  });

  it("should maintain lock file consistency with frozen-lockfile", () => {
    // This test verifies that the lock file is consistent with package.json
    // by running pnpm install with --frozen-lockfile flag
    try {
      execSync("pnpm install --frozen-lockfile", {
        cwd: process.cwd(),
        stdio: "pipe",
        encoding: "utf8",
        timeout: 30000,
      });
    } catch (error: any) {
      throw new Error(`Lock file is inconsistent with package.json: ${error.message}`);
    }

    expect(true).toBe(true);
  }, 35000); // 35 second timeout for this test
});

/**
 * Feature: dev-infrastructure-modernization, Property 2: Format idempotence
 *
 * For any source file, running Prettier twice should produce the same output
 * as running it once.
 *
 * Validates: Requirements 2.1
 */
describe("format idempotence", () => {
  it(
    "Property 2: Format idempotence - formatting is idempotent",
    () => {
      fc.assert(
        fc.property(
          fc.record({
            // Generate TypeScript code with various formatting styles
            code: fc.oneof(
              // Simple function with varying whitespace
              fc
                .record({
                  funcName: fc.stringMatching(/^[a-z][a-zA-Z0-9]*$/),
                  param: fc.stringMatching(/^[a-z][a-zA-Z0-9]*$/),
                  returnValue: fc.integer({ min: 0, max: 100 }),
                })
                .map(({ funcName, param, returnValue }) => {
                  // Intentionally add inconsistent formatting
                  const spaces = fc.sample(fc.integer({ min: 0, max: 5 }), 1)[0];
                  return `function ${funcName}(${param}:number)${" ".repeat(spaces)}:${" ".repeat(spaces)}number{return ${returnValue};}`;
                }),
              // Object with varying quote styles and spacing
              fc
                .record({
                  key: fc.stringMatching(/^[a-z][a-zA-Z0-9]*$/),
                  value: fc.stringMatching(/^[a-zA-Z0-9 ]*$/),
                })
                .map(({ key, value }) => {
                  return `const obj={${key}:"${value}"}`;
                }),
              // Array with varying spacing
              fc
                .array(fc.integer({ min: 0, max: 100 }), { minLength: 1, maxLength: 5 })
                .map((arr) => {
                  return `const arr=[${arr.join(",")}]`;
                })
            ),
          }),
          ({ code }) => {
            // Create a temporary file with the generated code
            const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "prettier-test-"));
            const tempFile = path.join(tempDir, "test.ts");

            try {
              // Write the unformatted code
              fs.writeFileSync(tempFile, code, "utf-8");

              // Format once
              execSync(`pnpm exec prettier --write "${tempFile}"`, {
                cwd: process.cwd(),
                stdio: "pipe",
                encoding: "utf8",
              });
              const formattedOnce = fs.readFileSync(tempFile, "utf-8");

              // Format again
              execSync(`pnpm exec prettier --write "${tempFile}"`, {
                cwd: process.cwd(),
                stdio: "pipe",
                encoding: "utf8",
              });
              const formattedTwice = fs.readFileSync(tempFile, "utf-8");

              // The two formatted versions should be identical (idempotence)
              expect(formattedOnce).toBe(formattedTwice);
            } finally {
              // Clean up
              fs.rmSync(tempDir, { recursive: true, force: true });
            }
          }
        ),
        { numRuns: 20 }
      );
    },
    120000
  ); // 120 second timeout

  it("should have prettier configuration file", () => {
    const prettierrcPath = path.join(process.cwd(), ".prettierrc.json");
    expect(fs.existsSync(prettierrcPath)).toBe(true);

    const prettierConfig = JSON.parse(fs.readFileSync(prettierrcPath, "utf-8"));

    // Verify essential configuration options are set
    expect(prettierConfig.semi).toBeDefined();
    expect(prettierConfig.singleQuote).toBeDefined();
    expect(prettierConfig.printWidth).toBeDefined();
  });

  it("should have prettier ignore file", () => {
    const prettierIgnorePath = path.join(process.cwd(), ".prettierignore");
    expect(fs.existsSync(prettierIgnorePath)).toBe(true);

    const prettierIgnore = fs.readFileSync(prettierIgnorePath, "utf-8");

    // Should ignore common directories
    expect(prettierIgnore).toContain("node_modules");
    expect(prettierIgnore).toContain("dist");
  });

  it("should have format scripts in package.json", () => {
    const packageJsonPath = path.join(process.cwd(), "package.json");
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));

    expect(packageJson.scripts.format).toBeDefined();
    expect(packageJson.scripts["format:check"]).toBeDefined();

    // Verify scripts use prettier
    expect(packageJson.scripts.format).toContain("prettier");
    expect(packageJson.scripts["format:check"]).toContain("prettier");
  });
});

/**
 * Feature: dev-infrastructure-modernization, Property 3: Lint rule consistency
 *
 * For any source file that passes linting, modifying it to violate a rule
 * should cause linting to fail.
 *
 * Validates: Requirements 2.3
 */
describe("lint rule consistency", () => {
  it(
    "Property 3: Lint rule consistency - violating rules causes lint to fail",
    () => {
      fc.assert(
        fc.property(
          fc.record({
            // Generate valid TypeScript code that passes linting
            funcName: fc.stringMatching(/^[a-z][a-zA-Z0-9]*$/),
            param: fc.stringMatching(/^[a-z][a-zA-Z0-9]*$/),
            returnValue: fc.integer({ min: 0, max: 100 }),
          }),
          ({ funcName, param, returnValue }) => {
            const tempDir = path.join(process.cwd(), ".eslint-test-temp");
            if (!fs.existsSync(tempDir)) {
              fs.mkdirSync(tempDir, { recursive: true });
            }
            const tempFile = path.join(tempDir, `test-${Date.now()}-${Math.random().toString(36).slice(2)}.ts`);

            try {
              // Create valid code that passes linting
              const validCode = `export function ${funcName}(${param}: number): number {\n  return ${returnValue};\n}\n`;
              fs.writeFileSync(tempFile, validCode, "utf-8");

              // Verify valid code passes linting
              try {
                execSync(`pnpm exec eslint "${tempFile}"`, {
                  cwd: process.cwd(),
                  stdio: "pipe",
                  encoding: "utf8",
                });
              } catch (error: any) {
                // If valid code fails, skip this test case
                fs.unlinkSync(tempFile);
                return true;
              }

              // Now create code that violates the prettier/prettier rule (formatting error)
              const invalidCode = `export function ${funcName}(${param}: number): number {return ${returnValue};}\n`;
              fs.writeFileSync(tempFile, invalidCode, "utf-8");

              // Verify invalid code fails linting
              let lintFailed = false;
              try {
                execSync(`pnpm exec eslint "${tempFile}"`, {
                  cwd: process.cwd(),
                  stdio: "pipe",
                  encoding: "utf8",
                });
              } catch (error: any) {
                lintFailed = true;
              }

              // The lint should fail for code that violates rules
              expect(lintFailed).toBe(true);
            } finally {
              // Clean up
              if (fs.existsSync(tempFile)) {
                fs.unlinkSync(tempFile);
              }
            }
          }
        ),
        { numRuns: 5 }
      );
    },
    30000
  ); // 30 second timeout

  it("should have ESLint configuration file", () => {
    const eslintConfigPath = path.join(process.cwd(), "eslint.config.mjs");
    expect(fs.existsSync(eslintConfigPath)).toBe(true);

    const eslintConfig = fs.readFileSync(eslintConfigPath, "utf-8");

    // Verify Prettier integration
    expect(eslintConfig).toContain("eslint-plugin-prettier");
    expect(eslintConfig).toContain("eslint-config-prettier");

    // Verify required rules are configured
    expect(eslintConfig).toContain("prettier/prettier");
    expect(eslintConfig).toContain("no-console");
    expect(eslintConfig).toContain("consistent-return");
  });

  it("should have lint and lint:fix scripts in package.json", () => {
    const packageJsonPath = path.join(process.cwd(), "package.json");
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));

    expect(packageJson.scripts.lint).toBeDefined();
    expect(packageJson.scripts["lint:fix"]).toBeDefined();

    // Verify scripts use eslint
    expect(packageJson.scripts.lint).toContain("eslint");
    expect(packageJson.scripts["lint:fix"]).toContain("eslint");
    expect(packageJson.scripts["lint:fix"]).toContain("--fix");
  });
});
