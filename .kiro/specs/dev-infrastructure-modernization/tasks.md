# Implementation Plan

- [x] 1. Phase 1: Migrate to pnpm
  - Remove package-lock.json and node_modules
  - Create .npmrc file with pnpm enforcement
  - Run pnpm install to generate pnpm-lock.yaml
  - Update package.json engines field to require pnpm
  - Update README.md installation instructions to use pnpm
  - _Requirements: 14.1, 14.2, 14.3, 14.4_

- [x] 1.1 Write property test for pnpm lock file generation
  - **Property: pnpm lock file consistency**
  - **Validates: Requirements 14.2**

- [x] 2. Phase 2: Add code formatting with Prettier
  - Install Prettier and related packages
  - Create .prettierrc.json configuration
  - Create .prettierignore file
  - Add format and format:check scripts to package.json
  - Run Prettier on entire codebase
  - _Requirements: 2.1, 2.2_

- [x] 2.1 Write property test for format idempotence
  - **Property 2: Format idempotence**
  - **Validates: Requirements 2.1**

- [x] 3. Phase 2: Enhance ESLint configuration
  - Install eslint-plugin-prettier and eslint-config-prettier
  - Update eslint.config.mjs with Prettier integration
  - Add no-console, consistent-return, and no-unused-imports rules
  - Add lint:fix script to package.json
  - Fix any new linting errors
  - _Requirements: 2.3, 2.4, 2.5_

- [x] 3.1 Write property test for lint rule consistency
  - **Property 3: Lint rule consistency**
  - **Validates: Requirements 2.3**

- [x] 4. Phase 2: Add EditorConfig
  - Create .editorconfig file
  - Configure indentation, line endings, and charset
  - Test with different editors
  - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5_

- [x] 5. Phase 3: Enhance TypeScript configuration (strict mode)
  - Update tsconfig.json with strict: true
  - Fix type errors from strict mode
  - Document common patterns for fixing errors
  - _Requirements: 4.1, 4.2_

- [x] 6. Phase 3: Add noUncheckedIndexedAccess
  - Enable noUncheckedIndexedAccess in tsconfig.json
  - Fix type errors from unchecked indexed access
  - Add null checks where needed
  - _Requirements: 4.3_

- [ ] 7. Phase 3: Add noUnusedLocals and noUnusedParameters
  - Enable noUnusedLocals and noUnusedParameters in tsconfig.json
  - Remove or prefix unused variables with underscore
  - _Requirements: 4.5_

- [ ] 8. Phase 3: Add additional strict flags
  - Enable noImplicitReturns, noFallthroughCasesInSwitch
  - Enable forceConsistentCasingInFileNames
  - Fix any new type errors
  - _Requirements: 4.4_

- [ ] 8.1 Write property test for type safety preservation
  - **Property 5: Type safety preservation**
  - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**

- [ ] 9. Phase 4: Create version sync script
  - Create scripts/ directory
  - Create scripts/sync-version.js to sync package.json and manifest.json
  - Add version script to package.json
  - Test version bumping workflow
  - _Requirements: 1.1, 1.2_

- [ ] 9.1 Write property test for version synchronization
  - **Property 1: Version synchronization**
  - **Validates: Requirements 1.1, 1.2**

- [ ] 10. Phase 4: Create manifest validation script
  - Create scripts/validate-manifest.js
  - Validate manifest.json against Obsidian schema
  - Add validate:manifest script to package.json
  - _Requirements: 10.1_

- [ ] 11. Phase 4: Add bundle size monitoring
  - Create scripts/check-bundle-size.js
  - Implement size checking and comparison logic
  - Create .bundle-size-cache.json for tracking
  - Add size script to package.json
  - Add .bundle-size-cache.json to .gitignore
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 11.1 Write property test for bundle size monotonicity
  - **Property 6: Bundle size monotonicity**
  - **Validates: Requirements 7.1, 7.2, 7.3**

- [ ] 12. Phase 4: Enhance hot reload in ESBuild
  - Update esbuild.config.mjs with enhanced watch plugin
  - Add build notifications and error recovery
  - Add debouncing for file changes
  - Test hot reload with test vault
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ] 12.1 Write property test for hot reload consistency
  - **Property 7: Hot reload consistency**
  - **Validates: Requirements 8.1, 8.2**

- [ ] 13. Phase 4: Add VS Code workspace configuration
  - Create .vscode/ directory
  - Create .vscode/settings.json with format on save
  - Create .vscode/extensions.json with recommended extensions
  - Create .vscode/launch.json for debugging
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [ ] 14. Phase 5: Add test coverage configuration
  - Update vitest.config.ts with coverage settings
  - Add coverage thresholds (60% for all metrics)
  - Add test:coverage script to package.json
  - Run coverage and verify thresholds
  - _Requirements: 9.1, 9.2, 9.3_

- [ ] 14.1 Write property test for test coverage non-regression
  - **Property 8: Test coverage non-regression**
  - **Validates: Requirements 9.1, 9.3**

- [ ] 15. Phase 5: Add conventional commits configuration
  - Install @commitlint/cli and @commitlint/config-conventional
  - Create .commitlintrc.json configuration
  - Define commit types and scopes
  - Create COMMIT_CONVENTION.md guide
  - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [ ] 15.1 Write property test for commit message validity
  - **Property 9: Commit message validity**
  - **Validates: Requirements 12.1, 12.2, 12.3**

- [ ] 16. Phase 5: Create CI workflow
  - Create .github/workflows/ci.yml
  - Add test job with type check, lint, format check, tests, and build
  - Add security job with pnpm audit
  - Add commitlint job for PR validation
  - Configure pnpm caching
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [ ] 16.1 Write property test for CI determinism
  - **Property 4: CI determinism**
  - **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**

- [ ] 17. Phase 5: Enhance release workflow
  - Update .github/workflows/release.yml to use pnpm
  - Add generate-notes flag for automatic changelog
  - Update Node version to 20
  - Test release workflow with a test tag
  - _Requirements: 1.3, 1.4, 1.5_

- [ ] 18. Phase 5: Create dependency update workflow
  - Create .github/workflows/dependency-update.yml
  - Configure weekly schedule
  - Add workflow_dispatch for manual triggers
  - Configure PR creation with peter-evans/create-pull-request
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 18.1 Write property test for dependency security
  - **Property 10: Dependency security**
  - **Validates: Requirements 13.1, 13.2**

- [ ] 19. Phase 6: Write CONTRIBUTING.md
  - Create CONTRIBUTING.md in root directory
  - Document prerequisites (Node 20+, pnpm)
  - Document installation and setup steps
  - Document development workflow
  - Document commit message format
  - Document pull request process
  - Document testing workflow
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 20. Phase 6: Write ARCHITECTURE.md
  - Create ARCHITECTURE.md in root directory
  - Document project structure and directory layout
  - Document inline elements system
  - Document custom table parser system
  - Document dice rolling system
  - Document deck management system
  - Document build system and configuration
  - _Requirements: 5.5, 5.6, 5.7_

- [ ] 21. Phase 6: Update README.md
  - Update installation instructions to use pnpm
  - Add badges for CI status
  - Add link to CONTRIBUTING.md
  - Add link to ARCHITECTURE.md
  - Update "From source" section with pnpm commands
  - _Requirements: 5.1_

- [ ] 22. Phase 6: Create development workflow guide
  - Create docs/ directory
  - Create docs/DEVELOPMENT.md
  - Document local development setup
  - Document testing strategies
  - Document debugging techniques
  - Document common issues and solutions
  - _Requirements: 5.1, 5.2_

- [ ] 23. Remove Ruby scripts
  - Delete tasks/version.rb
  - Delete tasks/release.rb
  - Remove Ruby from any documentation
  - Verify version and release workflows work without Ruby
  - _Requirements: 1.1_

- [ ] 24. Update package.json scripts
  - Add typecheck script (tsc --noEmit)
  - Add format script (prettier --write)
  - Add format:check script (prettier --check)
  - Add lint:fix script (eslint --fix)
  - Add test:coverage script (vitest --coverage)
  - Add size script (node scripts/check-bundle-size.js)
  - Add validate:manifest script (node scripts/validate-manifest.js)
  - Update existing scripts to use pnpm
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 7.1, 10.1_

- [ ] 25. Final integration testing
  - Run full CI workflow locally
  - Test version bumping end-to-end
  - Test release workflow with test tag
  - Verify hot reload works in test vault
  - Run all tests with coverage
  - Verify bundle size monitoring works
  - Test formatting and linting on sample files
  - Verify VS Code settings work correctly
  - _Requirements: All_

- [ ] 26. Create migration guide
  - Document breaking changes for developers (none expected)
  - Document new workflow for contributors
  - Document how to run new scripts
  - Document troubleshooting common issues
  - _Requirements: 4.6, 5.1_
