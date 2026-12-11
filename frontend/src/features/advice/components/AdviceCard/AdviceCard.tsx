'use client';
import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { AUDIENCE_ORDER, AUDIENCES, adviceFor } from '@/lib/domain/advice';
import { Card } from '@/components/ui/Card';
import { IconBulb } from '@/components/ui/Icons';
import type { Alert, Audience } from '@/types/domain';

/** Practical advice by audience, plus a question box answered from the advice library (no AI connected yet). */
export function AdviceCard({ top, audience, setAudience }: { top: Alert | undefined; audience: Audience; setAudience: (a: Audience) => void }) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const advice = adviceFor(top, audience);
  const [question, setQuestion] = useState('');
  const [asked, setAsked] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (question.trim()) setAsked(question.trim());
  };

  return (
    <Card id="advice" icon={<IconBulb size={19} />} title={t.L('What should I do?', 'តើខ្ញុំគួរធ្វើអ្វី?')} subtitle={t.L('Advice for the most serious warning', 'ដំបូន្មានសម្រាប់ការព្រមានធ្ងន់ធ្ងរបំផុត')} delay={0.1}>
      <div role="radiogroup" aria-label={t.L('Who is this for?', 'សម្រាប់អ្នកណា?')} className="flex flex-wrap gap-2">
        {AUDIENCE_ORDER.map((a) => {
          const on = a === audience;
          return (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setAudience(a)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                on ? 'border-navy-900 bg-navy-900 text-white' : 'border-line bg-white text-navy-700 hover:border-sky-400'
              }`}
            >
              {t.pick(AUDIENCES[a])}
            </button>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        <motion.p
          key={`${audience}-${top?.type ?? 'none'}-${t.lang}`}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          aria-live="polite"
          className="mt-4 rounded-xl border-l-4 border-blue-600 bg-sky-50 p-4 text-[15px] leading-relaxed text-ink"
        >
          {t.pick(advice)}
        </motion.p>
      </AnimatePresence>

      <form onSubmit={submit} className="mt-4 flex gap-2">
        <label htmlFor="advice-q" className="sr-only">{t.L('Ask a question', 'សួរសំណួរ')}</label>
        <input
          id="advice-q"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t.L('e.g. Can I dry rice tomorrow?', 'ឧ. តើស្អែកខ្ញុំអាចហាលស្រូវបានទេ?')}
          className="h-10 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm focus:border-sky-400 focus:outline-none"
        />
        <button type="submit" disabled={!question.trim()} className="rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-navy-700 disabled:opacity-50">
          {t.L('Ask', 'សួរ')}
        </button>
      </form>
      {asked && (
        <p className="mt-2 text-sm text-muted" aria-live="polite">
          {t.L(
            `The AI assistant is not connected in this prototype. For “${asked}”, follow the ${AUDIENCES[audience].en.toLowerCase()} advice above.`,
            `ជំនួយការ AI មិនទាន់ភ្ជាប់ក្នុងគំរូនេះទេ។ សម្រាប់ «${asked}» សូមធ្វើតាមដំបូន្មានសម្រាប់${AUDIENCES[audience].kh}ខាងលើ។`,
          )}
        </p>
      )}
    </Card>
  );
}
