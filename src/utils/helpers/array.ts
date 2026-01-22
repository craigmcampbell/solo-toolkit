export const identity = <T>(value: T): T => value;

export const shuffle = <T>(arr: T[]) => {
  let index = arr.length;
  let random = 0;

  while (index != 0) {
    random = Math.floor(Math.random() * index);
    index--;
    const indexVal = arr[index];
    const randomVal = arr[random];
    if (indexVal !== undefined && randomVal !== undefined) {
      [arr[index], arr[random]] = [randomVal, indexVal];
    }
  }
};

export function first<T>(arr: T[]): T {
  const value = arr[0];
  if (value === undefined) {
    throw new Error('Cannot get first element of empty array');
  }
  return value;
}

export function last<T>(arr: T[]): T {
  const value = arr[arr.length - 1];
  if (value === undefined) {
    throw new Error('Cannot get last element of empty array');
  }
  return value;
}

export function isEqual<T>(a: T[], b: T[]): boolean {
  if (a.length !== b.length) return false;
  if (!a.length || !b.length) return true;
  for (const i in a) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function isHead<T>(a: T[], b: T[]): boolean {
  if (!a.length || !b.length) return true;
  const arr = a.length > b.length ? a : b;
  for (const i in arr) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function removeBy<T>(arr: T[], fn: (item: T) => boolean): T[] {
  let i = 0;
  while (i < arr.length) {
    const item = arr[i];
    if (item !== undefined && fn(item)) {
      arr.splice(i, 1);
    } else {
      i++;
    }
  }
  return arr;
}
