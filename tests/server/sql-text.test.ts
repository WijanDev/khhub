import { describe, expect, it } from 'vite-plus/test';
import { isValidEmail, sqlText } from '../../src/server/sql-text';

describe('sql text and email helpers', () => {
  it('converts primitive SQL values and falls back for other types', () => {
    expect(sqlText('active')).toBe('active');
    expect(sqlText(12)).toBe('12');
    expect(sqlText(12n)).toBe('12');
    expect(sqlText(true)).toBe('true');
    expect(sqlText(Number.NaN, 'inactive')).toBe('inactive');
    expect(sqlText(undefined, 'inactive')).toBe('inactive');
    expect(sqlText({ status: 'active' }, 'inactive')).toBe('inactive');
    expect(sqlText(1)).toBe('1');
  });

  it('accepts a simple email and rejects malformed values', () => {
    expect(isValidEmail('officer@example.test')).toBe(true);
    expect(isValidEmail('missing-at.example.test')).toBe(false);
    expect(isValidEmail('two@@example.test')).toBe(false);
    expect(isValidEmail('officer@example')).toBe(false);
    expect(isValidEmail('officer@.test')).toBe(false);
    expect(isValidEmail('officer@example.')).toBe(false);
    expect(isValidEmail('off icer@example.test')).toBe(false);
  });
});
