import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { IconPaperclip, IconSparkles } from '@/components/ui/Icons';
import { MarkdownText } from '@/components/ui/MarkdownText';
import { SourceCitations } from '@/features/ai-chat/SourceCitations';
import { MAX_OWN_QUESTION, photoAccepted } from '@/lib/domain/fieldMessage';
import { useLanguage } from '@/providers/LanguageProvider';

export interface AiDraft {
  question: string;
  photo: File | null;
}

interface Props {
  text: string;
  sources: string[];
  streaming: boolean;
  busy: boolean;
  quotaReached: boolean;
  error: string | null;
  draft: AiDraft;
  onDraft: (draft: AiDraft) => void;
  onAsk: () => void;
}

/** The AI explains the weather at the field and, if given, a crop photo. */
export function FieldAi({ text, sources, streaming, busy, quotaReached, error, draft, onDraft, onAsk }: Props) {
  const { t } = useLanguage();
  const input = useRef<HTMLInputElement>(null);
  const [badPhoto, setBadPhoto] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!draft.photo) return;
    const url = URL.createObjectURL(draft.photo);
    setPreview(url);
    return () => {
      URL.revokeObjectURL(url);
      setPreview(null);
    };
  }, [draft.photo]);

  const pick = (file: File | undefined) => {
    if (input.current) input.current.value = '';
    if (!file) return;
    const ok = photoAccepted(file);
    setBadPhoto(!ok);
    if (ok) onDraft({ ...draft, photo: file });
  };

  return (
    <div className="space-y-4 text-[15px] leading-relaxed">
      <div className="space-y-3 print:hidden">
        <p className="text-[14px] text-fg2">
          {t.L(
            'The AI explains this weather for your field. You can add a question or a photo of your crop. The AI can be wrong. It uses 1 daily AI question.',
            'AI ពន្យល់អាកាសធាតុនេះសម្រាប់ដីរបស់អ្នក។ អ្នកអាចបន្ថែមសំណួរ ឬរូបថតដំណាំ។ AI អាចខុសបាន។ គិតជា ១ សំណួរ AI ប្រចាំថ្ងៃ។',
          )}
        </p>
        <div>
          <label htmlFor="field-ai-question" className="mb-2 block text-[14px] font-medium">
            {t.L('Your question (optional)', 'សំណួររបស់អ្នក (មិនបង្ខំ)')}
          </label>
          <textarea
            id="field-ai-question"
            rows={2}
            maxLength={MAX_OWN_QUESTION}
            value={draft.question}
            onChange={(e) => onDraft({ ...draft, question: e.currentTarget.value })}
            placeholder={t.L('For example: why are the leaves yellow?', 'ឧទាហរណ៍៖ ហេតុអ្វីស្លឹកឡើងលឿង?')}
            className="w-full resize-none rounded-xl border border-hair bg-surface px-3.5 py-2.5 text-[15px] leading-relaxed text-fg placeholder:text-fg2"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label={t.L('Crop photo', 'រូបថតដំណាំ')} onChange={(e) => pick(e.currentTarget.files?.[0])} className="hidden" />
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="v2-press inline-flex min-h-10 items-center gap-2 rounded-full border border-hair bg-surface px-4 text-[13.5px] font-medium text-fg hover:border-accent/50"
          >
            <IconPaperclip size={16} />
            {draft.photo ? t.L('Change photo', 'ប្ដូររូបថត') : t.L('Add a crop photo', 'បន្ថែមរូបថតដំណាំ')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onAsk}
            className="v2-press inline-flex min-h-10 items-center gap-2 rounded-full bg-accent px-5 text-[14px] font-medium text-on-accent disabled:opacity-50"
          >
            <IconSparkles size={16} />
            {busy ? t.L('AI is writing…', 'AI កំពុងសរសេរ…') : text ? t.L('Ask again', 'សួរម្ដងទៀត') : t.L('Ask AI', 'សួរ AI')}
          </button>
        </div>
        {badPhoto && (
          <p role="alert" className="text-[13.5px] text-[var(--lvc-red)]">
            {t.L('Choose a JPG, PNG or WebP image up to 10 MB.', 'ជ្រើសរូបភាព JPG, PNG ឬ WebP ទំហំមិនលើស 10 MB។')}
          </p>
        )}
        {draft.photo && preview && (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, never uploaded to an image service */}
            <img src={preview} alt={t.L('Your crop photo', 'រូបថតដំណាំរបស់អ្នក')} className="size-24 rounded-2xl border border-hair object-cover" />
            <button type="button" onClick={() => onDraft({ ...draft, photo: null })} className="min-h-10 rounded-full px-3 text-[13.5px] font-medium text-accent underline underline-offset-2">
              {t.L('Remove photo', 'ដករូបថតចេញ')}
            </button>
          </div>
        )}
      </div>

      {quotaReached && (
        <div className="rounded-2xl bg-[var(--lvb-yellow)] p-4 text-[14px] text-[var(--lvc-yellow)] print:hidden">
          <p className="font-semibold">{t.L('Daily AI limit reached', 'បានប្រើប្រាស់កូតា AI ប្រចាំថ្ងៃអស់ហើយ')}</p>
          <p className="mt-1">
            {t.L('Upgrade your plan with Bakong KHQR for more daily AI questions.', 'ដំឡើងគម្រោងតាម Bakong KHQR ដើម្បីទទួលបានសំណួរ AI ច្រើនជាងមុនក្នុងមួយថ្ងៃ។')}
          </p>
          <Link href="/billing" className="v2-press mt-2.5 inline-flex min-h-10 items-center rounded-full bg-accent px-4 text-[13.5px] font-medium text-on-accent">
            {t.L('Upgrade plan', 'ដំឡើងគម្រោង')} →
          </Link>
        </div>
      )}
      {error && <p role="alert" className="text-[14px] font-medium text-[var(--lvc-red)] print:hidden">{error}</p>}

      {(text || streaming) && (
        <div className="rounded-2xl border border-hair bg-well p-4 [overflow-wrap:anywhere]">
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-fg2">
            <IconSparkles size={14} className="text-accent" />
            {t.L('AI explanation, it can be wrong', 'ការពន្យល់ដោយ AI ដែលអាចខុសបាន')}
          </p>
          {text ? <MarkdownText content={text} className="mt-2" /> : <p className="mt-2 text-fg2">{t.L('AI is writing…', 'AI កំពុងសរសេរ…')}</p>}
          {sources.length > 0 && <SourceCitations sources={sources} compact />}
        </div>
      )}
    </div>
  );
}
