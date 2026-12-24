import { describe, expect, it } from 'vitest';
import { isStudentCardsFeatureEnabled } from '../featureFlags';

describe('student card feature flag', () => {
  it('is enabled by default so both parent and admin student views can download QR card PDFs', () => {
    expect(isStudentCardsFeatureEnabled(undefined)).toBe(true);
    expect(isStudentCardsFeatureEnabled(null)).toBe(true);
    expect(isStudentCardsFeatureEnabled('')).toBe(true);
    expect(isStudentCardsFeatureEnabled('true')).toBe(true);
  });

  it('can still be turned off explicitly as a kill switch', () => {
    expect(isStudentCardsFeatureEnabled('false')).toBe(false);
    expect(isStudentCardsFeatureEnabled('FALSE')).toBe(false);
    expect(isStudentCardsFeatureEnabled(' false ')).toBe(false);
    expect(isStudentCardsFeatureEnabled('0')).toBe(false);
  });
});
