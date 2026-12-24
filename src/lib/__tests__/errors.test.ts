import { describe, it, expect } from 'vitest';
import { getErrorMessage } from '../errors';

describe('getErrorMessage', () => {
  it('returns message from Error instances', () => {
    expect(getErrorMessage(new Error('Boom'), 'Fallback')).toBe('Boom');
  });

  it('extracts message from Supabase PostgREST plain error objects', () => {
    expect(getErrorMessage({ code: '42501', message: 'new row violates row-level security policy' }, 'Fallback')).toBe(
      'new row violates row-level security policy'
    );
  });

  it('falls back to code when message is missing on error objects', () => {
    expect(getErrorMessage({ code: '23505' }, 'Fallback')).toBe('Request failed (23505).');
  });

  it('handles strings, empty values, null, and undefined safely', () => {
    expect(getErrorMessage('Direct failure', 'Fallback')).toBe('Direct failure');
    expect(getErrorMessage('   ', 'Fallback')).toBe('Fallback');
    expect(getErrorMessage(null, 'Fallback')).toBe('Fallback');
    expect(getErrorMessage(undefined, 'Fallback')).toBe('Fallback');
    expect(getErrorMessage({}, 'Fallback')).toBe('Fallback');
  });
});
