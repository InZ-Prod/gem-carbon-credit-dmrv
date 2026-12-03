import type { Methodology } from '../types';

/**
 * Self-check against a T-VER methodology's section 5 (ลักษณะของกิจกรรมโครงการ /
 * applicability) and section 6 (เงื่อนไขของกิจกรรมโครงการ / project conditions).
 * The platform is a tool the project owner uses on their own — no consultant
 * onboards them — so the check runs BEFORE a project is picked, and a project
 * that fails it never reaches the PDD editor.
 *
 * Criteria are keyed by code + version: a new TGO version must get its own
 * entry, so an outdated checklist is never shown against a newer methodology.
 */

/** pass = meets it · na = not applicable to this project · fail = blocks registration. */
export type EligibilityOutcome = 'pass' | 'na' | 'fail';

export interface EligibilityOption {
  value: string;
  label: string;
  outcome: EligibilityOutcome;
}

export interface EligibilityQuestion {
  key: string;
  text: string;
  hint?: string;
  options: EligibilityOption[];
}

export interface MethodologyEligibility {
  /** Section 5 — what kind of activity qualifies. */
  applicability: EligibilityQuestion[];
  /** Section 6 — conditions every project must meet. */
  conditions: EligibilityQuestion[];
}

export type EligibilityAnswers = Record<string, string>;

export interface EligibilityResult {
  complete: boolean;
  eligible: boolean;
  /** Question texts answered with a failing option. */
  failed: string[];
}

/** Stored on the PDD's section_data so §2.2 of the official form can cite it later. */
export interface EligibilityRecord {
  methodology_code: string;
  methodology_version: string;
  answers: EligibilityAnswers;
  checked_at: string;
}

export const ELIGIBILITY_DATA_KEY = 'eligibility_check';

// Wording follows the official T-VER-S-F001 PDD §2.2 for T-VER-S-METH-01-01 v03
// (see templates/TverSF001Pdd.tsx — the same text the registry reviews).
const TVER_SOLAR_V03: MethodologyEligibility = {
  applicability: [
    {
      key: 's5_activity',
      text: 'โครงการผลิตไฟฟ้าจากพลังงานหมุนเวียน เพื่อใช้เองหรือจำหน่ายเข้าระบบสายส่ง ในรูปแบบใด',
      options: [
        { value: 'greenfield', label: 'ติดตั้งใหม่ (Greenfield)', outcome: 'pass' },
        { value: 'retrofit', label: 'ปรับปรุงระบบเดิม (Retrofit)', outcome: 'pass' },
        { value: 'replacement', label: 'ทดแทนระบบเดิม (Replacement)', outcome: 'pass' },
        { value: 'none', label: 'ไม่ใช่ทั้งหมด', outcome: 'fail' },
      ],
    },
  ],
  conditions: [
    {
      key: 's6_fossil',
      text: '1. ไฟฟ้าที่ผลิตได้ทดแทนไฟฟ้าจากเชื้อเพลิงฟอสซิล',
      hint: 'เช่น ทดแทนไฟจากสายส่ง กฟภ./กฟน. — ถ้าไฟที่ถูกทดแทนมาจากพลังงานหมุนเวียนอยู่แล้ว (เช่น กังหันลม) จะไม่เข้าเงื่อนไข',
      options: [
        { value: 'yes', label: 'ใช่', outcome: 'pass' },
        { value: 'no', label: 'ไม่ใช่', outcome: 'fail' },
      ],
    },
    {
      key: 's6_biomass',
      text: '2. ใช้เชื้อเพลิงชีวมวลหรือขยะมูลฝอย กำลังผลิตติดตั้งรวมเกิน 15 MW และขนส่งเชื้อเพลิงนอกรัศมี 200 กม.',
      hint: 'ถ้าใช่ ต้องประเมินการปล่อยก๊าซเรือนกระจกภายนอกขอบเขตโครงการ',
      options: [
        { value: 'na', label: 'ไม่เกี่ยวข้อง', outcome: 'na' },
        { value: 'assessed', label: 'ใช่ และประเมินการปล่อยนอกขอบเขตแล้ว', outcome: 'pass' },
        { value: 'not_assessed', label: 'ใช่ แต่ยังไม่ได้ประเมิน', outcome: 'fail' },
      ],
    },
    {
      key: 's6_community',
      text: '3. เป็นการผลิตไฟฟ้าจากพลังงานหมุนเวียนระดับชุมชน',
      hint: 'ระดับชุมชนต้องมีกำลังผลิตติดตั้งรวมไม่เกิน 100 kW และผลิตเพื่อใช้เองในชุมชน',
      options: [
        { value: 'na', label: 'ไม่เกี่ยวข้อง', outcome: 'na' },
        { value: 'meets', label: 'ใช่ และเข้าเงื่อนไข', outcome: 'pass' },
        { value: 'exceeds', label: 'ใช่ แต่เกิน 100 kW หรือไม่ได้ใช้เองในชุมชน', outcome: 'fail' },
      ],
    },
    {
      key: 's6_biogas',
      text: '4. นำก๊าซชีวภาพจากนอกขอบเขตโครงการมาใช้ประโยชน์',
      hint: 'ถ้าใช่ ต้องประเมินการปล่อยจากก๊าซชีวภาพที่รั่วไหลและการเผาทำลาย',
      options: [
        { value: 'na', label: 'ไม่เกี่ยวข้อง', outcome: 'na' },
        { value: 'assessed', label: 'ใช่ และประเมินการรั่วไหลแล้ว', outcome: 'pass' },
        { value: 'not_assessed', label: 'ใช่ แต่ยังไม่ได้ประเมิน', outcome: 'fail' },
      ],
    },
  ],
};

const CRITERIA: Record<string, MethodologyEligibility> = {
  'T-VER-S-METH-01-01@3': TVER_SOLAR_V03,
};

function versionKey(version: string): string {
  const raw = version.trim().replace(/^v(ersion)?\s*/i, '');
  return /^\d+$/.test(raw) ? String(Number(raw)) : raw;
}

/** Section 5–6 criteria for this exact methodology version, or null when none are loaded. */
export function eligibilityFor(m: Pick<Methodology, 'code' | 'version'>): MethodologyEligibility | null {
  return CRITERIA[`${m.code}@${versionKey(m.version)}`] ?? null;
}

/** Only T-VER methodologies carry TGO sections 5–6; REC (SF-02) has no such check. */
export function needsEligibilityCheck(m: Pick<Methodology, 'standard'>): boolean {
  return m.standard === 'T-VER';
}

export function evaluateEligibility(e: MethodologyEligibility, answers: EligibilityAnswers): EligibilityResult {
  const questions = [...e.applicability, ...e.conditions];
  const failed: string[] = [];
  let complete = true;
  for (const q of questions) {
    const opt = q.options.find((o) => o.value === answers[q.key]);
    if (!opt) { complete = false; continue; }
    if (opt.outcome === 'fail') failed.push(q.text);
  }
  return { complete, eligible: complete && failed.length === 0, failed };
}

/**
 * Full version wording, so the registry can see the platform tracks TGO's
 * current revision, kept short: '03' → 'V.3', 'v1.4.1' → 'V.1.4.1'.
 */
export function versionLabel(version: string): string {
  return `V.${versionKey(version)}`;
}

/** 'T-VER-S-METH-01-01 V.3' — how a methodology is named everywhere in the UI. */
export function methodologyLabel(m: Pick<Methodology, 'code' | 'version'>): string {
  return `${m.code} ${versionLabel(m.version)}`;
}
