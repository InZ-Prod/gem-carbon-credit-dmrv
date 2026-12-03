import { describe, it, expect } from 'vitest';
import { eligibilityFor, evaluateEligibility, methodologyLabel, needsEligibilityCheck, versionLabel } from './methodology-eligibility';

const SOLAR = { code: 'T-VER-S-METH-01-01', version: '03', standard: 'T-VER' as const };
const PASS = { s5_activity: 'retrofit', s6_fossil: 'yes', s6_biomass: 'na', s6_community: 'na', s6_biogas: 'na' };

describe('versionLabel / methodologyLabel', () => {
  it('spells out numeric TGO versions without leading zeros', () => {
    expect(versionLabel('03')).toBe('V.3');
    expect(methodologyLabel({ code: 'T-VER-S-METH-01-01', version: '03' })).toBe('T-VER-S-METH-01-01 V.3');
  });
  it('keeps dotted versions as written, without a duplicate v', () => {
    expect(versionLabel('v1.4.1')).toBe('V.1.4.1');
    expect(versionLabel('v1.0')).toBe('V.1.0');
  });
});

describe('eligibilityFor', () => {
  it('finds the solar v03 criteria whether the version is written 03, 3 or v3', () => {
    for (const version of ['03', '3', 'v3']) expect(eligibilityFor({ ...SOLAR, version })).not.toBeNull();
  });
  it('returns null for a version with no loaded criteria, so an old checklist is never reused', () => {
    expect(eligibilityFor({ ...SOLAR, version: '04' })).toBeNull();
    expect(eligibilityFor({ code: 'T-VER-F-01', version: 'v1.0' })).toBeNull();
  });
  it('only T-VER needs the check', () => {
    expect(needsEligibilityCheck({ standard: 'T-VER' })).toBe(true);
    expect(needsEligibilityCheck({ standard: 'REC' })).toBe(false);
  });
});

describe('evaluateEligibility', () => {
  const criteria = eligibilityFor(SOLAR)!;
  it('is incomplete until every question is answered', () => {
    expect(evaluateEligibility(criteria, { s5_activity: 'greenfield' })).toMatchObject({ complete: false, eligible: false });
  });
  it('passes when every answer passes or is not applicable', () => {
    expect(evaluateEligibility(criteria, PASS)).toEqual({ complete: true, eligible: true, failed: [] });
  });
  it('a wind-to-solar swap fails condition 1 even though section 5 passes', () => {
    const r = evaluateEligibility(criteria, { ...PASS, s6_fossil: 'no' });
    expect(r.eligible).toBe(false);
    expect(r.failed).toEqual(['1. ไฟฟ้าที่ผลิตได้ทดแทนไฟฟ้าจากเชื้อเพลิงฟอสซิล']);
  });
  it('reports a failure before the form is complete', () => {
    expect(evaluateEligibility(criteria, { s5_activity: 'none' }).failed).toHaveLength(1);
  });
});
