'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { adviceAlert, adviceFor, AUDIENCES } from '@/lib/domain/advice';
import { dayCondition, isCompleteDay } from '@/lib/domain/condition';
import { forecastLevel } from '@/lib/domain/areaLevel';
import { dayInQuestion } from '@/lib/domain/question';
import { streamAiAsk } from '@/lib/api/aiStream';
import { LevelLabel } from '@/components/ui/LevelLabel';
import { MarkdownText } from '@/components/ui/MarkdownText';
import { SolidCard } from '@/components/ui/SolidCard';
import { SourceCitations } from '@/features/ai-chat/SourceCitations';

interface StreamReply {
  key: string;
  answer: string;
  sources: string[];
  streaming: boolean;
  failed: boolean;
}

export function QuestionBox() {
  const { communeCode, session, drill } = useWeather();
  return <QuestionForm key={[communeCode, session?.userId, drill].join('-')} />;
}

function QuestionForm() {
  const { t } = useLanguage();
  const { status, days, audience, drill, communeCode, session } = useWeather();
  const [text, setText] = useState('');
  const [asked, setAsked] = useState<string | null>(null);
  const [reply, setReply] = useState<StreamReply | null>(null);

  const key = JSON.stringify([communeCode, asked, drill, session?.userId]);

  useEffect(() => {
    if (!asked || drill) return;
    const controller = new AbortController();
    setReply({ key, answer: '', sources: [], streaming: true, failed: false });

    streamAiAsk({
      code: communeCode,
      question: asked,
      token: session?.token,
      signal: controller.signal,
      onMeta: (meta) => {
        if (!controller.signal.aborted && meta.sources?.length) {
          setReply((prev) => (prev && prev.key === key ? { ...prev, sources: meta.sources ?? [] } : prev));
        }
      },
      onChunk: (chunk) => {
        if (!controller.signal.aborted) {
          setReply((prev) =>
            prev && prev.key === key ? { ...prev, answer: prev.answer + chunk } : prev,
          );
        }
      },
      onDone: (meta) => {
        if (!controller.signal.aborted) {
          setReply((prev) =>
            prev && prev.key === key
              ? { ...prev, sources: meta.sources ?? prev.sources, streaming: false }
              : prev,
          );
        }
      },
    }).catch(() => {
      if (!controller.signal.aborted) {
        setReply((prev) =>
          prev && prev.key === key ? { ...prev, streaming: false, failed: true } : prev,
        );
      }
    });

    return () => controller.abort();
  }, [asked, communeCode, drill, key, session]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) setAsked(text.trim());
  };

  const examples = [
    t.L('Can I dry rice tomorrow?', 'តើស្អែកខ្ញុំអាចហាលស្រូវបានទេ?'),
    t.L('Is it safe to fish today?', 'តើថ្ងៃនេះចេញនេសាទបានទេ?'),
  ];

  const dayIndex = asked ? dayInQuestion(asked) : null;
  const day = dayIndex === null ? undefined : days?.[dayIndex];
  const alerts = status.kind === 'warning' ? status.alerts : [];
  const dayAlert = dayIndex === null ? adviceAlert(alerts) : alerts.find((a) => a.day === dayIndex);
  const known = dayIndex === null ? status.kind === 'warning' || status.kind === 'clear' : isCompleteDay(day);
  const currentReply = reply?.key === key ? reply : null;

  return (
    <SolidCard
      title={t.L('Ask about the weather', 'សួរអំពីអាកាសធាតុ')}
      note={t.L('Live AI + RAG', 'AI ផ្ទាល់')}
    >
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={t.L('Your question', 'សំណួររបស់អ្នក')}
          placeholder={examples[0]}
          enterKeyHint="send"
          className="h-12 min-w-0 flex-1 rounded-xl border border-hair bg-surface px-3.5 text-[16px] placeholder:text-fg2"
        />
        <button
          type="submit"
          className="v2-press min-h-12 shrink-0 rounded-xl bg-accent px-5 text-[16px] font-semibold text-on-accent"
        >
          {t.L('Ask', 'សួរ')}
        </button>
      </form>
      <div className="mt-2 flex flex-wrap gap-2">
        {examples.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => {
              setText(q);
              setAsked(q);
            }}
            className="v2-press min-h-11 rounded-xl bg-well px-3.5 text-left text-[14px] font-medium leading-snug"
          >
            {q}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {asked && (
          <div className="mt-3 rounded-2xl bg-well p-4">
            <p className="text-[15px] font-semibold leading-relaxed">{asked}</p>
            {!drill && (
              <div className="mt-2">
                {currentReply?.answer ? (
                  <MarkdownText content={currentReply.answer} />
                ) : currentReply?.failed ? (
                  <p className="text-[15px] text-fg2">
                    {t.L('Advisor unavailable right now.', 'មិនអាចប្រើ AI បានទេនៅពេលនេះ។')}
                  </p>
                ) : (
                  <p className="text-[15px] text-fg2">
                    {t.L('Asking the AI advisor…', 'កំពុងសួរជំនួយការ AI…')}
                  </p>
                )}
                {currentReply && currentReply.sources.length > 0 && (
                  <SourceCitations sources={currentReply.sources} compact />
                )}
              </div>
            )}
            {dayIndex !== null &&
              (isCompleteDay(day) ? (
                <div className="mt-2.5 border-t border-hair pt-2.5 text-[15px] leading-relaxed">
                  <p className="flex flex-wrap items-center gap-x-3 font-medium">
                    {t.dayHeading(dayIndex, day.date)}
                    {t.L(': ', '៖ ')}
                    {t.pick(dayCondition(day).label)} <LevelLabel level={forecastLevel(days, dayIndex)} />
                  </p>
                  <p>
                    {t.L(
                      `Rain ${t.num(day.rainMm, 1)} mm, chance ${day.rainChance}%, high ${t.num(day.maxTempC)}°C, gusts ${day.maxGustKmh} km/h.`,
                      `ភ្លៀង ${t.num(day.rainMm, 1)} ម.ម ឱកាស ${t.digits(day.rainChance)}% ក្ដៅបំផុត ${t.num(day.maxTempC)}°C ខ្យល់កន្ត្រាក់ ${t.digits(day.maxGustKmh)} គ.ម/ម៉ោង។`,
                    )}
                  </p>
                  <p className="text-[13px] text-fg2">
                    {drill
                      ? t.L('Drill numbers, not real', 'លេខសមយុទ្ធ មិនមែនពិត')
                      : t.L('Open-Meteo forecast', 'ការព្យាករណ៍ Open-Meteo')}
                  </p>
                </div>
              ) : (
                <p className="mt-2.5 text-[15px] font-medium">
                  {t.L('The forecast for that day is missing.', 'គ្មានទិន្នន័យព្យាករណ៍សម្រាប់ថ្ងៃនោះទេ។')}
                </p>
              ))}
            <p className="mt-2.5 text-[15px] leading-[1.75]">
              {known ? (
                <>
                  <strong className="font-semibold">
                    {t.pick(AUDIENCES[audience])}
                    {t.L(': ', '៖ ')}
                  </strong>
                  {t.pick(adviceFor(dayAlert, audience))}
                </>
              ) : (
                t.L(
                  'Without the data we can’t say what is safe. Ask your commune office or listen to the radio.',
                  'បើគ្មានទិន្នន័យ យើងមិនអាចប្រាប់ថាមានសុវត្ថិភាពឬទេ។ សូមសួរសាលាឃុំ ឬស្ដាប់វិទ្យុ។',
                )
              )}
            </p>
          </div>
        )}
      </div>
    </SolidCard>
  );
}
