# TypeScript Strict Mode Migration Guide

This document explains common patterns for fixing TypeScript strict mode errors in the Solo RPG Toolkit codebase.

## Overview

Strict mode enables several TypeScript compiler flags that catch more potential bugs at compile time:
- `noImplicitAny`: Requires explicit type annotations
- `strictNullChecks`: Prevents null/undefined errors
- `strictFunctionTypes`: Ensures function parameter types are correct
- `strictBindCallApply`: Type-checks bind, call, and apply
- `strictPropertyInitialization`: Requires class properties to be initialized
- `noImplicitThis`: Requires explicit type for 'this'
- `alwaysStrict`: Emits "use strict" in JavaScript output

## Common Patterns and Fixes

### 1. Property Initialization (TS2564)

**Error:** `Property 'x' has no initializer and is not definitely assigned in the constructor.`

**Pattern:** Class properties that are initialized in a method called from the constructor.

**Solution:** Use the definite assignment assertion operator (`!`)

```typescript
// Before
class MyClass {
  value: number;
  el: HTMLElement;
  
  constructor(opts: Options) {
    this.parseValue(opts);  // Initializes properties
  }
}

// After
class MyClass {
  value!: number;
  el!: HTMLElement;
  
  constructor(opts: Options) {
    this.parseValue(opts);  // Initializes properties
  }
}
```

**When to use:**
- Properties initialized in helper methods called from constructor
- Properties initialized in lifecycle methods (e.g., `generateDOM()`)
- DOM elements created after construction

### 2. Dropdown onChange Type Mismatch (TS2345)

**Error:** `Argument of type '(value: CustomType) => void' is not assignable to parameter of type '(value: string) => any'`

**Pattern:** Obsidian dropdown components that pass string values but we want typed values.

**Solution:** Use type assertion in the callback

```typescript
// Before
dropdown.onChange(async (value: ViewType) => {
  this.settings.defaultView = value;
});

// After
dropdown.onChange(async (value) => {
  this.settings.defaultView = value as ViewType;
});
```

**When to use:**
- Obsidian dropdown components
- Any callback where the library provides a broader type than needed

### 3. Implicit 'this' Type (TS2683)

**Error:** `'this' implicitly has type 'any' because it does not have a type annotation.`

**Pattern:** Functions that use `this` without explicit typing.

**Solution:** Add explicit `this` parameter type

```typescript
// Before
function debounced(...args: Parameters<T>) {
  const later = () => {
    func.apply(this, args);  // Error: implicit 'this'
  };
}

// After
function debounced(this: any, ...args: Parameters<T>) {
  const later = () => {
    func.apply(this, args);  // OK
  };
}
```

**When to use:**
- Utility functions that preserve `this` context
- Callbacks that need to access `this`

### 4. Index Signature Errors (TS7053)

**Error:** `Element implicitly has an 'any' type because expression of type 'string' can't be used to index type 'X'`

**Pattern:** Dynamic property access on objects without index signatures.

**Solution:** Use type assertion or add index signature

```typescript
// Before
const value = this.rolls[dice];  // Error if rolls doesn't have index signature

// After - Option 1: Type assertion
const rolls = this.rolls as Record<string, number[][]>;
const value = rolls[dice];

// After - Option 2: Add index signature to type
interface Rolls {
  [key: string]: number[][];
}
```

**When to use:**
- Dynamic property access with string keys
- Objects used as dictionaries/maps

### 5. MenuItem Type Compatibility (TS2345)

**Error:** `Property 'setSubmenu' is missing in type 'MenuItem' but required in type 'SubMenuItem'`

**Pattern:** Obsidian's MenuItem type doesn't include all methods we need.

**Solution:** Cast to the extended type when needed

```typescript
// Before
const createItem = (item: MenuItemOption) => (menuItem: SubMenuItem) => {
  // Error when passing to menu.addItem()
};

// After
const createItem = (item: MenuItemOption) => (menuItem: MenuItem) => {
  const subMenuItem = menuItem as SubMenuItem;
  subMenuItem.setSubmenu();  // Now OK
};
```

**When to use:**
- Working with Obsidian's Menu API
- Extending third-party types

## Best Practices

### 1. Prefer Explicit Initialization

When possible, initialize properties directly:

```typescript
// Good
class MyClass {
  value: number = 0;
  items: string[] = [];
}

// Use ! only when necessary
class MyClass {
  value!: number;  // Initialized in parseValue()
}
```

### 2. Use Optional Properties

If a property might not be set, make it optional:

```typescript
// Instead of
class MyClass {
  el!: HTMLElement;  // Might not be set
}

// Consider
class MyClass {
  el?: HTMLElement;  // Explicitly optional
}
```

### 3. Type Guards for Null Checks

Use type guards to narrow types:

```typescript
// Good
if (this.el) {
  this.el.classList.add('active');  // TypeScript knows el is defined
}

// Also good
const el = this.el;
if (!el) return;
el.classList.add('active');  // TypeScript knows el is defined
```

### 4. Avoid `any` When Possible

Use specific types or `unknown` instead of `any`:

```typescript
// Avoid
function process(data: any) { }

// Better
function process(data: unknown) {
  if (typeof data === 'string') {
    // TypeScript knows data is string here
  }
}

// Best
function process(data: MyType) { }
```

## Migration Strategy

When enabling strict mode on an existing codebase:

1. **Enable strict mode** in tsconfig.json
2. **Run type check** to see all errors
3. **Group errors by type** (property initialization, type mismatches, etc.)
4. **Fix systematically** by pattern, not file-by-file
5. **Test after each batch** of fixes
6. **Document patterns** for future reference

## Testing After Migration

Always run the full test suite after strict mode migration:

```bash
pnpm exec tsc --noEmit  # Type check
pnpm test               # Run tests
pnpm lint               # Check linting
```

## References

- [TypeScript Strict Mode](https://www.typescriptlang.org/tsconfig#strict)
- [Definite Assignment Assertions](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-7.html#definite-assignment-assertions)
- [Type Assertions](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions)
