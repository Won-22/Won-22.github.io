export function countWithSpaces(s: string): number {
  return Array.from(s.replace(/\r\n/g, '\n')).length;
}

export function countWithoutSpaces(s: string): number {
  return Array.from(s.replace(/\s/g, '')).length;
}
