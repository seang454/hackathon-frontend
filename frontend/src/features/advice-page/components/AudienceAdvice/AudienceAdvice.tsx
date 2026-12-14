'use client';
import type { KeyboardEvent } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { adviceAlert, adviceFor, AUDIENCE_ORDER, AUDIENCES } from '@/lib/domain/advice';
import type { Audience } from '@/types/domain';

/** Space kept while loading, close to the real length, so the page does not jump. */
const RESERVED: Record<Audience, string> = { farmer: 'min-h-[168px] sm:min-h-[84px]', fisher: 'min-h-[84px]', family: 'min-h-[84px]', school: 'min-h-[56px]' };

/** All four groups side by side. The chosen one is used on Home, in the question box and in the message. */
export function AudienceAdvice() {
  const { t } = useLanguage();
  const { status, audience, setAudience } = useWeather();
  const alert = status.kind === 'warning' ? adviceAlert(status.alerts) : undefined;
  const ready = status.kind === 'warning' || status.kind === 'clear';

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const i = (AUDIENCE_ORDER.indexOf(audience) + dir + AUDIENCE_ORDER.length) % AUDIENCE_ORDER.length;
    setAudience(AUDIENCE_ORDER[i]);
    (e.currentTarget.children[i] as HTMLElement).focus();
  };

  return (
    <section aria-labelledby="who">
      <h2 id="who" className="px-1 pb-2 pt-1 text-[18px] font-semibold leading-relaxed">{t.L('What to do', 'អ្វីដែលត្រូវធ្វើ')}</h2>
      <div role="radiogroup" aria-labelledby="who" onKeyDown={onKey} className="grid gap-3 sm:grid-cols-2 lg:gap-5">
        {AUDIENCE_ORDER.map((a) => {
          const on = a === audience;
          const text = ready
            ? t.pick(adviceFor(alert, a))
            : status.kind === 'loading'
              ? t.L('Loading advice…', 'កំពុងបើកដំបូន្មាន…')
              : t.L('The data is missing, so we can’t give advice. Ask your commune office or listen to the radio.', 'គ្មានទិន្នន័យ ដូច្នេះមិនអាចផ្ដល់ដំបូន្មានបានទេ។ សូមសួរសាលាឃុំ ឬស្ដាប់វិទ្យុ។');
          return (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => setAudience(a)}
              className={`v2-press flex gap-3 rounded-[22px] bg-surface p-4 text-left shadow-[var(--c-shadow)] outline-offset-2 sm:p-5 ${on ? 'ring-2 ring-accent' : ''}`}
            >
              <span aria-hidden="true" className={`mt-1.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? 'border-accent' : 'border-fg2'}`}>
                {on && <span className="size-2.5 rounded-full bg-accent" />}
              </span>
              <span className="min-w-0">
                <span className="block text-[17px] font-semibold leading-relaxed">{t.pick(AUDIENCES[a])}</span>
                <span className={`mt-0.5 block text-[16px] leading-[1.75] ${status.kind === 'loading' ? RESERVED[a] : ''}`}>{text}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
