export const rollIntervals = [30, 60, 60, 90, 90, 120, 160];

export const random = (min: number, max: number, not = NaN): number => {
  let result = not;
  while (result === not || Number.isNaN(result)) {
    result = Math.floor(Math.random() * (max - min + 1)) + min;
  }
  return result;
};

export const roll = (max: number, not = -1): number => random(1, max, not);

export const nrandom = (quantity: number, min: number, max: number, not = NaN): number => {
  let result = not;
  while (result === not || Number.isNaN(result)) {
    result = 0;
    for (let i = 0; i < quantity; i++) {
      result += Math.floor(Math.random() * (max - min + 1)) + min;
    }
  }
  return result;
};

export const nroll = (quantity: number, max: number, not = -1): number => nrandom(quantity, 1, max, not);

export const randomFrom = <T>(values: T[], not: T | null = null): T => {
  if (!values?.length) {
    const value = values[0];
    if (value === undefined) {
      throw new Error('Cannot select from empty array');
    }
    return value;
  } else if (values.length <= 1) {
    const value = values[0];
    if (value === undefined) {
      throw new Error('Cannot select from empty array');
    }
    return value;
  } else if (not === null) {
    const value = values[random(0, values.length - 1)];
    if (value === undefined) {
      throw new Error('Random selection returned undefined');
    }
    return value;
  } else {
    let result: T | undefined = not;
    while (result === not) {
      result = values[random(0, values.length - 1)];
    }
    if (result === undefined) {
      throw new Error('Random selection returned undefined');
    }
    return result;
  }
};

// d66 rolling: rolls 2d6 and combines as tens/ones digits (11-66)
export const rollD66 = (): number => {
  const tens = roll(6);
  const ones = roll(6);
  return tens * 10 + ones;
};

// Maps d66 result (11-66) to array index (0-35)
export const d66ToIndex = (d66Value: number): number => {
  const tens = Math.floor(d66Value / 10);
  const ones = d66Value % 10;
  return (tens - 1) * 6 + (ones - 1);
};

// Maps array index (0-35) to d66 result (11-66)
export const indexToD66 = (index: number): number => {
  const tens = Math.floor(index / 6) + 1;
  const ones = (index % 6) + 1;
  return tens * 10 + ones;
};
