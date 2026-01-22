import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { rollD66, d66ToIndex, indexToD66 } from './dice';

describe('d66 Rolling', () => {
  /**
   * Feature: d66-rolling-support, Property 2: d66 roll validity
   * 
   * For any d66 roll result, the value should be in the range 11-66 
   * and both digits should be in the range 1-6 (no digits 0, 7, 8, or 9).
   * 
   * Validates: Requirements 1.2, 3.2
   */
  it('Property 2: d66 roll validity - all d66 rolls produce valid values', () => {
    fc.assert(
      fc.property(fc.constant(null), () => {
        const result = rollD66();
        
        // Check that result is in valid range
        expect(result).toBeGreaterThanOrEqual(11);
        expect(result).toBeLessThanOrEqual(66);
        
        // Extract tens and ones digits
        const tens = Math.floor(result / 10);
        const ones = result % 10;
        
        // Both digits must be in range 1-6
        expect(tens).toBeGreaterThanOrEqual(1);
        expect(tens).toBeLessThanOrEqual(6);
        expect(ones).toBeGreaterThanOrEqual(1);
        expect(ones).toBeLessThanOrEqual(6);
        
        // Ensure no invalid digits (0, 7, 8, 9)
        expect(tens).not.toBe(0);
        expect(tens).not.toBe(7);
        expect(tens).not.toBe(8);
        expect(tens).not.toBe(9);
        expect(ones).not.toBe(0);
        expect(ones).not.toBe(7);
        expect(ones).not.toBe(8);
        expect(ones).not.toBe(9);
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: d66-rolling-support, Property 3: d66 index mapping bijection
   * 
   * For any valid d66 value (11-66), mapping it to an array index (0-35) 
   * and back should produce the original d66 value.
   * 
   * Validates: Requirements 1.2
   */
  it('Property 3: d66 index mapping bijection - round trip preserves d66 values', () => {
    // Generator for valid d66 values (11-66)
    // Valid d66 values have tens digit 1-6 and ones digit 1-6
    const validD66Generator = fc.integer({ min: 1, max: 6 }).chain(tens =>
      fc.integer({ min: 1, max: 6 }).map(ones => tens * 10 + ones)
    );

    fc.assert(
      fc.property(validD66Generator, (d66Value) => {
        // Map d66 value to index and back
        const index = d66ToIndex(d66Value);
        const roundTrip = indexToD66(index);
        
        // Round trip should preserve the original value
        expect(roundTrip).toBe(d66Value);
        
        // Additionally verify index is in valid range (0-35)
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index).toBeLessThanOrEqual(35);
      }),
      { numRuns: 100 }
    );
  });
});
