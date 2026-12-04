import { ageForRanges, ageLabel } from './index';

describe('patient age', () => {
  const at = new Date('2026-03-25T12:00:00Z');
  it('labels entered ages as Y / M / D', () => {
    expect(ageLabel({ ageYears: 25 })).toBe('25 Y');
    expect(ageLabel({ ageYears: 2, ageMonths: 3, ageDays: 0 })).toBe('2 Y 3 M');
    expect(ageLabel({ ageYears: 0, ageMonths: 5, ageDays: 10 })).toBe('5 M 10 D');
    expect(ageLabel({ ageYears: 0 })).toBe('< 1 Y');
    expect(ageLabel({})).toBeUndefined();
  });
  it('works the age out from the date of birth', () => {
    expect(ageLabel({ dateOfBirth: '2026-01-20' }, at)).toBe('2 M 5 D');
    expect(ageLabel({ dateOfBirth: '2020-03-25' }, at)).toBe('6 Y');
    expect(ageLabel({ dateOfBirth: '2026-03-25' }, at)).toBe('0 D');
  });
  it('uses completed years for normal ranges', () => {
    expect(ageForRanges({ ageYears: 2, ageMonths: 11 })).toBe(2);
    expect(ageForRanges({ ageMonths: 5 })).toBe(0);
    expect(ageForRanges({})).toBeUndefined();
  });
});
