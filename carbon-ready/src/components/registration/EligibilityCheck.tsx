import { useState } from 'react';
import { AlertTriangle, ArrowRight, Check, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import {
  eligibilityFor, evaluateEligibility, methodologyLabel,
  type EligibilityAnswers, type EligibilityQuestion,
} from '../../lib/methodology-eligibility';
import type { Methodology } from '../../types';

function QuestionBlock({ q, value, onChange }: {
  q: EligibilityQuestion; value: string | undefined; onChange: (v: string) => void;
}) {
  return (
    <fieldset className="border-t border-rule py-3 first:border-t-0 first:pt-0">
      <legend className="sr-only">{q.text}</legend>
      <p className="text-sm leading-snug text-ink">{q.text}</p>
      {q.hint && <p className="mt-0.5 text-xs text-ink-meta">{q.hint}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {q.options.map((o) => {
          const active = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              data-testid={`elig-${q.key}-${o.value}`}
              onClick={() => onChange(o.value)}
              className={`min-h-8 rounded-md border px-3 py-1 text-sm transition-colors
                ${active ? 'border-brand-600 bg-brand-50 font-medium text-brand-800' : 'border-rule bg-surface text-ink-secondary hover:border-brand-100 hover:bg-ground'}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Step 3 of registration (option A from the 2026-11 dMRV meeting): the owner
 * self-checks the chosen methodology's section 5 and 6 before picking a
 * project. Failing any condition stops the flow with "ไม่เข้าข่าย".
 */
export function EligibilityCheck({ methodology, onPass, onChangeMethodology }: {
  methodology: Methodology;
  onPass: (answers: EligibilityAnswers) => void;
  onChangeMethodology: () => void;
}) {
  const criteria = eligibilityFor(methodology);
  const [answers, setAnswers] = useState<EligibilityAnswers>({});
  const [acknowledged, setAcknowledged] = useState(false);
  const set = (key: string, v: string) => setAnswers((a) => ({ ...a, [key]: v }));

  const header = (
    <Card className="mb-3 flex flex-wrap items-start justify-between gap-3 p-4">
      <div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-surface-sunk px-2 py-0.5 text-xs font-medium text-ink-meta">{methodology.standard}</span>
        </div>
        <div data-testid="elig-version" className="mt-1.5 font-mono text-sm font-semibold text-ink">{methodologyLabel(methodology)}</div>
        <div className="text-sm text-ink-secondary">{methodology.name}</div>
      </div>
      <Button variant="ghost" size="sm" onClick={onChangeMethodology}>เปลี่ยน methodology</Button>
    </Card>
  );

  if (!criteria) {
    return (
      <div data-testid="eligibility-check">
        {header}
        <Card className="space-y-3 p-5">
          <p role="status" className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
            <span>ยังไม่มีเกณฑ์หัวข้อ 5–6 ของ {methodologyLabel(methodology)} ในระบบ — ตรวจลักษณะและเงื่อนไขกิจกรรมโครงการกับเอกสารของ อบก. ด้วยตนเองก่อนเริ่ม</span>
          </p>
          <label className="flex items-start gap-2 text-sm text-ink">
            <input type="checkbox" className="mt-1" checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)} data-testid="elig-ack" />
            ตรวจหัวข้อ 5 (ลักษณะของกิจกรรมโครงการ) และหัวข้อ 6 (เงื่อนไขของกิจกรรมโครงการ) กับเอกสาร อบก. แล้ว โครงการเข้าข่าย
          </label>
          <div className="flex justify-end">
            <Button disabled={!acknowledged} onClick={() => onPass({ manual_ack: 'yes' })}>
              ถัดไป: เลือกโปรเจกต์ <ArrowRight size={16} aria-hidden />
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const result = evaluateEligibility(criteria, answers);
  return (
    <div data-testid="eligibility-check">
      {header}
      <Card className="mb-3 p-5">
        <h2 className="mb-3 text-base font-semibold text-ink">หัวข้อ 5 · ลักษณะของกิจกรรมโครงการ</h2>
        {criteria.applicability.map((q) => (
          <QuestionBlock key={q.key} q={q} value={answers[q.key]} onChange={(v) => set(q.key, v)} />
        ))}
      </Card>
      <Card className="mb-3 p-5">
        <h2 className="mb-3 text-base font-semibold text-ink">หัวข้อ 6 · เงื่อนไขของกิจกรรมโครงการ</h2>
        {criteria.conditions.map((q) => (
          <QuestionBlock key={q.key} q={q} value={answers[q.key]} onChange={(v) => set(q.key, v)} />
        ))}
      </Card>

      {result.failed.length > 0 ? (
        <div role="alert" data-testid="elig-result-fail"
          className="flex flex-wrap items-center justify-between gap-3 rounded-sheet border border-red-200 bg-red-50 px-4 py-3">
          <div className="text-sm text-red-800">
            <div className="flex items-center gap-1.5 font-semibold"><X size={16} aria-hidden /> ไม่เข้าข่าย methodology นี้ — ยื่นขึ้นทะเบียนไม่ได้</div>
            <ul className="mt-1 list-disc pl-5 text-xs">
              {result.failed.map((t) => <li key={t}>ไม่ผ่าน: {t}</li>)}
            </ul>
          </div>
          <Button variant="secondary" onClick={onChangeMethodology}>เลือก methodology อื่น</Button>
        </div>
      ) : result.eligible ? (
        <div role="status" data-testid="elig-result-pass"
          className="flex flex-wrap items-center justify-between gap-3 rounded-sheet border border-brand-100 bg-brand-50 px-4 py-3">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-brand-800"><Check size={16} aria-hidden /> เข้าเงื่อนไขครบ — ไปเลือกโปรเจกต์ต่อได้</div>
          <Button onClick={() => onPass(answers)}>ถัดไป: เลือกโปรเจกต์ <ArrowRight size={16} aria-hidden /></Button>
        </div>
      ) : (
        <p className="rounded-sheet bg-ground px-4 py-3 text-sm text-ink-meta">ตอบให้ครบทุกข้อเพื่อดูผลการตรวจ</p>
      )}
    </div>
  );
}
