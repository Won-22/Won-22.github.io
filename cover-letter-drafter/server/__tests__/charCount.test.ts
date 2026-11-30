import { describe, it, expect } from 'vitest';
import { countWithSpaces, countWithoutSpaces } from '../../shared/charCount';

describe('charCount', () => {
  it('한글과 공백을 센다', () => {
    expect(countWithSpaces('안녕 하세요')).toBe(6);
    expect(countWithoutSpaces('안녕 하세요')).toBe(5);
  });
  it('영문과 숫자를 센다', () => {
    expect(countWithSpaces('abc 123')).toBe(7);
    expect(countWithoutSpaces('abc 123')).toBe(6);
  });
  it('이모지를 1자로 센다', () => {
    expect(countWithSpaces('좋아👍')).toBe(3);
  });
  it('줄바꿈: \\n과 \\r\\n 모두 1자, 공백 제외에서는 빠진다', () => {
    expect(countWithSpaces('가\n나')).toBe(3);
    expect(countWithSpaces('가\r\n나')).toBe(3);
    expect(countWithoutSpaces('가\r\n나\t다')).toBe(3);
  });
  it('빈 문자열은 0', () => {
    expect(countWithSpaces('')).toBe(0);
    expect(countWithoutSpaces('')).toBe(0);
  });
});
