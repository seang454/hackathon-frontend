'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  IconArrowUp,
  IconCheck,
  IconClose,
  IconCopy,
  IconDrop,
  IconPaperclip,
  IconPlus,
  IconSearch,
  IconSparkles,
  IconSprout,
  IconSun,
  IconUser,
  IconWind,
} from '@/components/ui/Icons';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { MarkdownText } from '@/components/ui/MarkdownText';
import { env } from '@/config/env';
import { useResource } from '@/hooks/useResource';
import { getJson } from '@/lib/api/client';
import { AiStreamError, streamAiAsk, type AiStreamMeta } from '@/lib/api/aiStream';
import { useAppState } from '@/providers/AppStateProvider';
import { photoAccepted } from '@/lib/domain/fieldMessage';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { SourceCitations } from './SourceCitations';

interface CropOption {
  code: string;
  nameEn: string;
  nameKh: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imagePreview?: string;
  meta?: AiStreamMeta;
  sources?: string[];
  streaming?: boolean;
  error?: boolean;
  limitReached?: boolean;
  errorDetail?: string;
}

interface ChatThread {
  id: string;
  backendId?: number;
  title: string;
  locationCode?: string;
  cropCode?: string;
  updatedAt: string;
  messages: ChatMessage[];
}

interface BackendHistoryRow {
  id: number;
  locationCode: string;
  cropCode: string | null;
  question: string;
  answer: string;
  modelUsed: string;
  createdAt: string;
}

/** The server accepts questions up to this length. */
const MAX_QUESTION = 1000;
const STORAGE_PREFIX = 'wfc.chat.threads.v1:';

function loadLocalThreads(storageKey: string): ChatThread[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatThread[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalThreads(storageKey: string, threads: ChatThread[]) {
  try {
    // Strip transient blob URLs and streaming flags before persisting
    const clean = threads.slice(0, 40).map((th) => ({
      ...th,
      messages: th.messages.map((m) => ({
        id: m.id,
        role: m.role,
        text: m.text,
        meta: m.meta,
        sources: m.sources,
      })),
    }));
    localStorage.setItem(storageKey, JSON.stringify(clean));
  } catch {
    /* quota full or private mode */
  }
}

function detectClarificationKind(text: string): 'crop' | 'location' | null {
  if (!text) return null;
  if (
    /(បញ្ជាក់.{0,24}ដំណាំ|ដំណាំ.{0,30}បញ្ជាក់|ដំណាំមួយណា|ដំណាំណា|ប្រភេទដំណាំ|ដំណាំអ្វី|ឈ្មោះដំណាំ|which crop|what crop|specify.{0,24}crop|crop type|kind of crop|confirm.{0,24}crop|choose.{0,16}crop)/i.test(
      text,
    )
  ) {
    return 'crop';
  }
  if (
    /(បញ្ជាក់.{0,24}(ខេត្ត|ទីតាំង)|ខេត្តណា|ខេត្តមួយណា|ទីតាំងណា|which province|what province|specify.{0,24}(location|province)|your location)/i.test(
      text,
    )
  ) {
    return 'location';
  }
  if (/(សូមបញ្ជាក់បន្ថែម|សូមប្រាប់បន្ថែម|please clarify|could you clarify|please specify)/i.test(text)) {
    return 'crop';
  }
  return null;
}

function QuickClarifyCard({
  kind,
  crops,
  lang,
  t,
  disabled,
  onSubmit,
}: {
  kind: 'crop' | 'location';
  crops: CropOption[];
  lang: 'en' | 'kh';
  t: ReturnType<typeof useLanguage>['t'];
  disabled: boolean;
  onSubmit: (answerText: string, cropCode?: string) => void;
}) {
  const [pickedCode, setPickedCode] = useState<string>('');
  const [pickedLabel, setPickedLabel] = useState<string>('');
  const [customText, setCustomText] = useState('');

  const quickLocations = [
    { code: '02', en: 'Battambang', kh: 'បាត់ដំបង' },
    { code: '07', en: 'Kampot', kh: 'កំពត' },
    { code: '17', en: 'Siem Reap', kh: 'សៀមរាប' },
    { code: '12', en: 'Phnom Penh', kh: 'ភ្នំពេញ' },
    { code: '03', en: 'Kampong Cham', kh: 'កំពង់ចាម' },
    { code: '21', en: 'Takeo', kh: 'តាកែវ' },
  ];

  const extraCrops = [
    { code: '', en: 'Durian', kh: 'ទុរេន' },
    { code: '', en: 'Cashew', kh: 'ស្វាយចន្ទី' },
    { code: '', en: 'Mango', kh: 'ស្វាយ' },
  ];

  const options =
    kind === 'crop'
      ? [
          ...crops.map((c) => ({ code: c.code, label: lang === 'kh' ? c.nameKh : c.nameEn })),
          ...extraCrops.map((c) => ({ code: c.code, label: lang === 'kh' ? c.kh : c.en })),
        ]
      : quickLocations.map((p) => ({ code: p.code, label: lang === 'kh' ? p.kh : p.en }));

  const canSubmit = !disabled && (Boolean(pickedLabel) || Boolean(customText.trim()));

  function handleConfirm(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    const chosen = customText.trim() || pickedLabel;
    const reply =
      kind === 'crop'
        ? t.L(`My crop is ${chosen}. Please give me the full advice.`, `ដំណាំរបស់ខ្ញុំគឺ ${chosen}។ សូមផ្ដល់ដំបូន្មានលម្អិត។`)
        : t.L(`My location is ${chosen}. Please give me the full advice.`, `ទីតាំងរបស់ខ្ញុំគឺ ${chosen}។ សូមផ្ដល់ដំបូន្មានលម្អិត។`);
    onSubmit(reply, kind === 'crop' && !customText.trim() ? pickedCode : undefined);
  }

  return (
    <form
      onSubmit={handleConfirm}
      className="mt-3.5 rounded-2xl border border-accent/25 bg-well/80 p-3.5 shadow-xs"
    >
      <p className="mb-2.5 flex items-center gap-1.5 text-[13px] font-semibold text-fg">
        <IconSparkles size={14} className="text-accent" />
        {kind === 'crop'
          ? t.L('Choose your crop or type another below', 'ជ្រើសរើសប្រភេទដំណាំ ឬវាយបញ្ចូលខាងក្រោម')
          : t.L('Choose your province or type a location', 'ជ្រើសរើសខេត្ត ឬវាយបញ្ចូលទីតាំង')}
      </p>

      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = pickedLabel === opt.label && !customText.trim();
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                setPickedCode(opt.code);
                setPickedLabel(opt.label);
                setCustomText('');
              }}
              className={`v2-press min-h-9 rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                active
                  ? 'bg-accent text-on-accent shadow-xs'
                  : 'border border-hair bg-surface/90 text-fg hover:border-accent hover:text-accent'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 flex gap-2">
        <input
          value={customText}
          onChange={(e) => {
            setCustomText(e.target.value);
            if (e.target.value.trim()) {
              setPickedCode('');
              setPickedLabel('');
            }
          }}
          placeholder={
            kind === 'crop'
              ? t.L('Or type another crop (e.g. Durian, Mango, Cashew)…', 'ឬវាយឈ្មោះដំណាំផ្សេងទៀត (ឧ. ធុរេន ស្វាយ ស្វាយចន្ទី)…')
              : t.L('Or type your province / district…', 'ឬវាយឈ្មោះខេត្ត ឬស្រុករបស់អ្នក…')
          }
          className="min-h-10 min-w-0 flex-1 rounded-xl border border-hair bg-surface px-3 text-[13.5px] text-fg placeholder:text-fg2 focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className="v2-press inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 text-[13.5px] font-semibold text-on-accent transition-opacity disabled:opacity-40"
        >
          {t.L('Submit', 'បញ្ជូន')}
          <IconArrowUp size={15} />
        </button>
      </div>
    </form>
  );
}

export function AiChatPage() {
  const { t, lang } = useLanguage();
  const { session } = useAppState();
  const { commune, communeCode } = useWeather();
  const reduce = useReducedMotion();

  const crops = useResource('agriculture:crops', () => getJson<CropOption[]>('/agriculture/crops'));
  const storageKey = `${STORAGE_PREFIX}${session?.userId ?? 'guest'}`;

  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyLoading, setHistoryLoading] = useState(false);

  const [input, setInput] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [showCitations, setShowCitations] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [planInfo, setPlanInfo] = useState<{ code: string; nameEn: string; nameKh: string; aiDailyLimit: number } | null>(null);

  useEffect(() => {
    if (!session?.token) {
      setPlanInfo(null);
      return;
    }
    fetch(`${env.apiUrl}/billing/subscription`, {
      headers: { Authorization: `Bearer ${session.token}`, Accept: 'application/json' },
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { effectivePlan?: { code: string; nameEn: string; nameKh: string; aiDailyLimit: number } } | null) => {
        if (data?.effectivePlan) setPlanInfo(data.effectivePlan);
      })
      .catch(() => {
        /* ignore */
      });
  }, [session?.token]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Load local threads + merge backend /api/v1/ai/history when signed in
  const syncHistory = useCallback(async () => {
    const local = loadLocalThreads(storageKey);
    setThreads(local);

    if (!session?.token) return;
    setHistoryLoading(true);
    try {
      const res = await fetch(`${env.apiUrl}/ai/history`, {
        headers: { Authorization: `Bearer ${session.token}`, Accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) return;
      const rows = (await res.json()) as BackendHistoryRow[];
      if (!Array.isArray(rows)) return;

      setThreads((prev) => {
        const existingByBackendId = new Set(prev.map((th) => th.backendId).filter(Boolean));
        const existingQuestions = new Set(prev.map((th) => th.messages[0]?.text.trim()));
        const merged = [...prev];

        for (const row of rows) {
          if (existingByBackendId.has(row.id)) continue;
          if (existingQuestions.has(row.question.trim())) continue;
          merged.push({
            id: `srv-${row.id}`,
            backendId: row.id,
            title: row.question,
            locationCode: row.locationCode,
            cropCode: row.cropCode ?? undefined,
            updatedAt: row.createdAt,
            messages: [
              { id: `srv-u-${row.id}`, role: 'user', text: row.question },
              {
                id: `srv-a-${row.id}`,
                role: 'assistant',
                text: row.answer,
                meta: {
                  locationCode: row.locationCode,
                  cropCode: row.cropCode ?? undefined,
                  modelUsed: row.modelUsed,
                },
              },
            ],
          });
        }
        merged.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
        saveLocalThreads(storageKey, merged);
        return merged;
      });
    } catch {
      /* ignore network hiccup */
    } finally {
      setHistoryLoading(false);
    }
  }, [session?.token, storageKey]);

  useEffect(() => {
    void syncHistory();
  }, [syncHistory]);

  const activeThread = useMemo(
    () => threads.find((th) => th.id === activeThreadId) ?? null,
    [threads, activeThreadId],
  );
  const messages = useMemo(() => activeThread?.messages ?? [], [activeThread]);

  const filteredThreads = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (th) =>
        th.title.toLowerCase().includes(q) ||
        (th.cropCode && th.cropCode.toLowerCase().includes(q)),
    );
  }, [threads, historyQuery]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'end' });
  }, [messages.length, activeThreadId, reduce]);

  const placeName = commune
    ? lang === 'kh'
      ? commune.province.kh
      : commune.province.en
    : lang === 'kh'
      ? 'កម្ពុជា'
      : 'Cambodia';

  const examples = [
    {
      icon: IconSprout,
      text: t.L(
        `How is today's weather in ${placeName} and how should I care for wet-season rice?`,
        `តើអាកាសធាតុនៅ${placeName}ថ្ងៃនេះយ៉ាងណា ហើយគួរថែទាំស្រូវវស្សាយ៉ាងណា?`,
      ),
    },
    {
      icon: IconWind,
      text: t.L(
        `When is the best window to spray fertilizer or pesticide in ${placeName} over the next 48 hours?`,
        `តើពេលណាល្អបំផុតសម្រាប់បាញ់ជី ឬថ្នាំកសិកម្មនៅ${placeName}ក្នុងរយៈពេល ៤៨ ម៉ោងខាងមុខ?`,
      ),
    },
    {
      icon: IconSun,
      text: t.L(
        `Is it safe to sun-dry harvested rice or pepper in ${placeName} over the next 3 days?`,
        `តើអាចហាលស្រូវ ឬម្រេចនៅ${placeName}ក្នុងរយៈពេល ៣ ថ្ងៃខាងមុខបានទេ?`,
      ),
    },
    {
      icon: IconDrop,
      text: t.L(
        `What are the heavy rain or flood risks for farms in ${placeName} this week?`,
        `តើមានហានិភ័យភ្លៀងខ្លាំង ឬទឹកជំនន់សម្រាប់ដំណាំនៅ${placeName}សប្ដាហ៍នេះឬទេ?`,
      ),
    },
  ];

  const [imageError, setImageError] = useState('');

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError('');
    if (!photoAccepted(file)) {
      e.target.value = '';
      setImageError(t.L('Choose a JPG, PNG or WebP image up to 10 MB.', 'ជ្រើសរូបភាព JPG, PNG ឬ WebP ទំហំមិនលើស 10 MB។'));
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    e.target.value = '';
  }

  function clearImage() {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
  }

  function startNewThread() {
    abortRef.current?.abort();
    setActiveThreadId(null);
    setInput('');
    clearImage();
    setBusy(false);
    setMobileHistoryOpen(false);
  }

  function selectThread(thread: ChatThread) {
    abortRef.current?.abort();
    setBusy(false);
    setActiveThreadId(thread.id);
    if (thread.cropCode) setSelectedCrop(thread.cropCode);
    setMobileHistoryOpen(false);
  }

  function deleteThread(threadId: string) {
    setThreads((prev) => {
      const next = prev.filter((th) => th.id !== threadId);
      saveLocalThreads(storageKey, next);
      return next;
    });
    if (activeThreadId === threadId) setActiveThreadId(null);
  }

  function updateThreadMessages(threadId: string, updater: (msgs: ChatMessage[]) => ChatMessage[]) {
    setThreads((prev) => {
      const next = prev.map((th) =>
        th.id === threadId
          ? { ...th, updatedAt: new Date().toISOString(), messages: updater(th.messages) }
          : th,
      );
      saveLocalThreads(storageKey, next);
      return next;
    });
  }

  async function sendQuestion(questionText: string, overrideCrop?: string) {
    const trimmed = questionText.trim();
    if ((!trimmed && !imageFile) || busy) return;

    const displayQuestion = trimmed || t.L('Analyze this crop photo', 'សូមវិភាគរូបភាពដំណាំនេះ');
    const userMsgId = `u-${Date.now()}`;
    const aiMsgId = `a-${Date.now() + 1}`;
    const attachedFile = imageFile;
    const attachedPreview = imagePreview ?? undefined;

    const promptForBackend =
      trimmed || t.L('Please inspect this crop photo and give advice.', 'សូមពិនិត្យរូបភាពដំណាំនេះ និងផ្ដល់ដំបូន្មាន។');
    const history = (activeThread?.messages ?? [])
      .filter((m) => m.text && !m.error)
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text.slice(0, 640)}`)
      .join('\n');

    let targetThreadId = activeThreadId;
    const effectiveCode = activeThread?.locationCode || communeCode;
    const effectiveCrop = overrideCrop || selectedCrop || activeThread?.cropCode || undefined;

    const newMessages: ChatMessage[] = [
      { id: userMsgId, role: 'user', text: displayQuestion, imagePreview: attachedPreview },
      { id: aiMsgId, role: 'assistant', text: '', sources: [], streaming: true },
    ];

    if (!targetThreadId) {
      targetThreadId = `th-${Date.now()}`;
      const newThread: ChatThread = {
        id: targetThreadId,
        title: displayQuestion,
        locationCode: effectiveCode,
        cropCode: effectiveCrop,
        updatedAt: new Date().toISOString(),
        messages: newMessages,
      };
      setThreads((prev) => {
        const next = [newThread, ...prev];
        saveLocalThreads(storageKey, next);
        return next;
      });
      setActiveThreadId(targetThreadId);
    } else {
      updateThreadMessages(targetThreadId, (msgs) => [...msgs, ...newMessages]);
    }

    const threadId = targetThreadId;
    setInput('');
    setImageFile(null);
    setImagePreview(null);
    setBusy(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamAiAsk({
        code: effectiveCode,
        crop: effectiveCrop,
        question: promptForBackend,
        history: history || undefined,
        image: attachedFile,
        token: session?.token,
        signal: controller.signal,
        onMeta: (meta) => {
          if (controller.signal.aborted) return;
          setThreads((prev) =>
            prev.map((th) =>
              th.id === threadId
                ? {
                    ...th,
                    locationCode: meta.locationCode ?? th.locationCode,
                    cropCode: meta.cropCode ?? th.cropCode,
                    messages: th.messages.map((m) =>
                      m.id === aiMsgId ? { ...m, meta, sources: meta.sources ?? m.sources } : m,
                    ),
                  }
                : th,
            ),
          );
        },
        onChunk: (chunk) => {
          if (controller.signal.aborted) return;
          setThreads((prev) =>
            prev.map((th) =>
              th.id === threadId
                ? {
                    ...th,
                    messages: th.messages.map((m) =>
                      m.id === aiMsgId ? { ...m, text: m.text + chunk } : m,
                    ),
                  }
                : th,
            ),
          );
        },
        onDone: (meta) => {
          if (controller.signal.aborted) return;
          updateThreadMessages(threadId, (msgs) =>
            msgs.map((m) =>
              m.id === aiMsgId
                ? {
                    ...m,
                    meta: { ...m.meta, ...meta },
                    sources: meta.sources ?? m.sources,
                    streaming: false,
                  }
                : m,
            ),
          );
        },
      });
    } catch (err) {
      if (!controller.signal.aborted) {
        const isLimit = err instanceof AiStreamError && err.status === 429;
        const detail = err instanceof Error ? err.message : undefined;
        updateThreadMessages(threadId, (msgs) =>
          msgs.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  streaming: false,
                  error: !m.text,
                  limitReached: isLimit,
                  errorDetail: detail,
                }
              : m,
          ),
        );
      }
    } finally {
      if (abortRef.current === controller) setBusy(false);
      updateThreadMessages(threadId, msgs => msgs.map(m => m.id === aiMsgId
        ? { ...m, streaming: false, text: controller.signal.aborted && !m.text ? t.L('Stopped.', 'បានបញ្ឈប់។') : m.text }
        : m));
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendQuestion(input);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion(input);
    }
  }

  const isEmpty = messages.length === 0;

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-hair pb-3">
        <Link
          href="/"
          className="v2-press inline-flex min-h-9 items-center gap-1 rounded-full bg-well px-3 text-[13px] font-semibold text-fg hover:bg-fg/10"
        >
          ← {t.L('Home', 'ទំព័រដើម')}
        </Link>
        <button
          type="button"
          onClick={startNewThread}
          className="v2-press inline-flex min-h-9 items-center gap-1 rounded-full bg-accent px-3 text-[13px] font-semibold text-on-accent hover:opacity-95"
        >
          <IconPlus size={14} />
          {t.L('New', 'ថ្មី')}
        </button>
      </div>

      {/* Search History */}
      <label className="mt-3 flex min-h-10 items-center gap-2 rounded-xl border border-hair bg-surface/75 px-3">
        <IconSearch size={15} className="shrink-0 text-fg2" />
        <input
          value={historyQuery}
          onChange={(e) => setHistoryQuery(e.target.value)}
          placeholder={t.L('Search chats…', 'ស្វែងរកប្រវត្តិ…')}
          className="w-full bg-transparent text-[13px] text-fg placeholder:text-fg2 focus:outline-none"
        />
      </label>

      {/* History List */}
      <div className="no-scrollbar mt-3 flex-1 overflow-y-auto">
        <p className="mb-1.5 px-1.5 text-[11px] font-semibold uppercase tracking-wider text-fg2">
          {t.L('Recent chats', 'ប្រវត្តិសន្ទនា')}
        </p>

        {historyLoading && !threads.length ? (
          <p className="px-2 py-3 text-[13px] text-fg2">{t.L('Loading history…', 'កំពុងផ្ទុកប្រវត្តិ…')}</p>
        ) : filteredThreads.length === 0 ? (
          <p className="px-2 py-3 text-[13px] leading-relaxed text-fg2">
            {t.L('No conversations yet. Ask a question to start.', 'មិនទាន់មានប្រវត្តិសន្ទនាទេ។ សូមសួរសំណួរដើម្បីចាប់ផ្ដើម។')}
          </p>
        ) : (
          <ul className="space-y-1">
            {filteredThreads.map((th) => {
              const active = th.id === activeThreadId;
              return (
                <li key={th.id} className="group relative flex items-center">
                  <button
                    type="button"
                    onClick={() => selectThread(th)}
                    className={`v2-press flex w-full flex-col rounded-xl px-3 py-2.5 pr-8 text-left transition-colors ${
                      active
                        ? 'bg-surface/95 text-accent shadow-xs ring-1 ring-hair'
                        : 'text-fg hover:bg-well/80'
                    }`}
                  >
                    <span className="line-clamp-1 text-[13.5px] font-medium leading-snug">
                      {th.title}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-fg2">
                      {th.cropCode && <span>{th.cropCode}</span>}
                      <span>·</span>
                      <span>{t.dayMonth(th.updatedAt.slice(0, 10))}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteThread(th.id);
                    }}
                    aria-label={t.L('Delete chat', 'លុបការសន្ទនា')}
                    className="absolute right-1.5 grid size-7 place-items-center rounded-lg text-fg2 opacity-0 transition-opacity hover:bg-fg/10 hover:text-fg group-hover:opacity-100 focus:opacity-100"
                  >
                    <IconClose size={13} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Bottom Plan + Account Sync Footer */}
      <div className="mt-3 space-y-2 border-t border-hair pt-3">
        <Link
          href="/billing"
          className="v2-press flex items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent/10 px-3 py-2.5 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/15"
        >
          <span className="flex min-w-0 items-center gap-2">
            <IconSparkles size={15} className="shrink-0" />
            <span className="truncate">
              {planInfo
                ? `${lang === 'kh' ? planInfo.nameKh : planInfo.nameEn} · ${t.digits(planInfo.aiDailyLimit)}/${t.L('day', 'ថ្ងៃ')}`
                : t.L('Upgrade Plan · KHQR', 'ដំឡើងគម្រោង · KHQR')}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-on-accent">
            {t.L('Upgrade', 'ដំឡើង')}
          </span>
        </Link>

        {session ? (
          <Link
            href="/sign-in"
            className="flex items-center gap-2.5 rounded-xl bg-well px-3 py-2 text-[13px] font-medium text-fg hover:bg-fg/10"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
              <IconUser size={14} />
            </span>
            <span className="min-w-0 flex-1 truncate">
              <span className="block truncate font-semibold">{session.fullName}</span>
              <span className="block text-[11px] text-fg2">{t.L('Synced with account', 'បានភ្ជាប់ជាមួយគណនី')}</span>
            </span>
          </Link>
        ) : (
          <Link
            href="/sign-in"
            className="v2-press flex items-center justify-center gap-2 rounded-xl bg-well px-3 py-2.5 text-[13px] font-semibold text-fg hover:bg-fg/10"
          >
            <IconUser size={15} />
            {t.L('Sign in to sync history', 'ចូលគណនីដើម្បីរក្សាទុកប្រវត្តិ')}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-[calc(100svh-24px)] gap-3 overflow-hidden">
      {/* Desktop Collapsible History Sidebar */}
      {historyOpen && (
        <aside className="glass-card hidden h-full w-[272px] shrink-0 flex-col overflow-hidden rounded-[28px] p-4 lg:flex">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile History Drawer */}
      {mobileHistoryOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label={t.L('Close history', 'បិទប្រវត្តិ')}
            onClick={() => setMobileHistoryOpen(false)}
            className="fixed inset-0 bg-black/35 backdrop-blur-xs"
          />
          <aside className="v2-glass relative z-10 flex h-full w-[290px] max-w-[85vw] flex-col p-4">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Chat Canvas */}
      <div className="glass-card flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[28px] p-4 sm:p-6">
        {/* Top Chat Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hair pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* This page has no bar at the bottom. On a computer the open history already holds this link. */}
            <Link
              href="/"
              className={`v2-press inline-flex min-h-9 items-center gap-1 rounded-full bg-well px-3 text-[13px] font-semibold text-fg hover:bg-fg/10 ${historyOpen ? 'lg:hidden' : ''}`}
            >
              ← {t.L('Home', 'ទំព័រដើម')}
            </Link>
            {/* Sidebar Toggle (Desktop) */}
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              aria-label={t.L('Toggle chat history', 'បើក ឬបិទប្រវត្តិសន្ទនា')}
              className="v2-press hidden min-h-9 items-center gap-1.5 rounded-full bg-well px-3 text-[13px] font-semibold text-fg hover:bg-fg/10 lg:inline-flex"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M9 4v16" />
              </svg>
              {historyOpen ? t.L('Hide history', 'លាក់ប្រវត្តិ') : t.L('History', 'ប្រវត្តិ')}
            </button>

            {/* History Drawer Toggle (Mobile) */}
            <button
              type="button"
              onClick={() => setMobileHistoryOpen(true)}
              className="v2-press inline-flex min-h-9 items-center gap-1.5 rounded-full bg-well px-3 text-[13px] font-semibold text-fg hover:bg-fg/10 lg:hidden"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M9 4v16" />
              </svg>
              {t.L('History', 'ប្រវត្តិ')}
            </button>


            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-well px-3 py-1.5 text-[13px] font-semibold text-fg">
              <IconSparkles size={15} className="text-accent" />
              {t.L('Cambodia Agri-AI · RAG', 'ជំនួយការ AI កសិកម្ម')}
            </span>
            <span className="hidden items-center gap-1.5 rounded-full bg-well px-3 py-1.5 text-[12px] font-medium text-fg2 sm:inline-flex">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
              {placeName}
            </span>
          </div>

          <button
            type="button"
            onClick={startNewThread}
            className="v2-press inline-flex min-h-9 items-center gap-1.5 rounded-full bg-fg px-3.5 text-[13px] font-semibold text-page transition-opacity hover:opacity-90"
          >
            <IconPlus size={15} />
            {t.L('New Thread', 'សន្ទនាថ្មី')}
          </button>
        </header>

        {/* Main Body */}
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-4 pt-4">
          {isEmpty ? (
            <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-4 sm:py-8">
              <div
                aria-hidden="true"
                className="mb-5 grid size-12 place-items-center rounded-2xl border border-hair bg-well text-accent"
              >
                <IconSparkles size={22} />
              </div>

              <h1 className="text-center text-[24px] font-medium leading-[1.4] text-fg sm:text-[32px]">
                {t.L('Cambodia weather & farming advisor', 'ជំនួយការអាកាសធាតុ និងកសិកម្មកម្ពុជា')}
                <span className="mt-1.5 block text-[16px] font-normal text-fg2 sm:text-[18px]">
                  {t.L('Ask about live weather, crops, soil, or upload a field photo', 'សួរអំពីអាកាសធាតុផ្ទាល់ ដំណាំ ដី ឬផ្ញើរូបភាពដំណាំ')}
                </span>
              </h1>
            </div>
          ) : (
            <div className="no-scrollbar mx-auto min-h-0 w-full max-w-5xl flex-1 space-y-4 overflow-y-auto overscroll-contain">
              {messages.map((msg, msgIndex) =>
                msg.role === 'user' ? (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-xl bg-accent px-4 py-3 text-[15px] leading-relaxed text-on-accent shadow-sm">
                      {msg.imagePreview && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={msg.imagePreview}
                          alt={t.L('Uploaded crop photo', 'រូបភាពដំណាំដែលបានផ្ទុកឡើង')}
                          className="mb-2 max-h-48 rounded-xl object-cover"
                        />
                      )}
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-1 size-8 shrink-0 rounded-full shadow-sm"
                      style={{
                        background:
                          'radial-gradient(circle at 32% 28%, #e0f7ff 0%, #5fd3e6 40%, #0f5f73 85%)',
                      }}
                    />
                    <div className="min-w-0 flex-1 rounded-[24px] rounded-tl-md border border-hair bg-surface/80 p-4 shadow-xs sm:p-5">
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                          {msg.meta?.locationNameEn && (
                            <span className="rounded-full bg-well px-2.5 py-0.5 font-semibold text-fg">
                              {lang === 'kh' && msg.meta.locationNameKh
                                ? msg.meta.locationNameKh
                                : msg.meta.locationNameEn}
                            </span>
                          )}
                          {msg.meta?.cropCode && (
                            <span className="rounded-full bg-accent/12 px-2.5 py-0.5 font-semibold text-accent">
                              {msg.meta.cropCode}
                            </span>
                          )}
                        </div>
                        {msg.text && !msg.streaming && (
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(msg.text).then(() => {
                                setCopiedId(msg.id);
                                setTimeout(() => setCopiedId((id) => (id === msg.id ? null : id)), 2000);
                              });
                            }}
                            className="v2-press inline-flex items-center gap-1 rounded-lg bg-well px-2.5 py-1 text-[12px] font-medium text-fg2 hover:text-fg"
                          >
                            {copiedId === msg.id ? <IconCheck size={14} className="text-emerald-500" /> : <IconCopy size={14} />}
                            {copiedId === msg.id ? t.L('Copied', 'បានចម្លង') : t.L('Copy', 'ចម្លង')}
                          </button>
                        )}
                      </div>

                      {msg.text ? (
                        <MarkdownText content={msg.text} />
                      ) : msg.limitReached ? (
                        <div className="rounded-2xl border border-amber-500/30 bg-[var(--lvb-yellow)] p-4 text-fg">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[15px] font-bold" style={{ color: 'var(--lvc-yellow)' }}>
                              {t.L('Daily AI limit reached', 'ដល់ដែនកំណត់ប្រើប្រាស់ AI ប្រចាំថ្ងៃ')}
                            </p>
                            <span className="rounded-full bg-surface/80 px-2.5 py-0.5 text-[11.5px] font-semibold text-fg2">
                              {planInfo
                                ? `${lang === 'kh' ? planInfo.nameKh : planInfo.nameEn} (${t.digits(planInfo.aiDailyLimit)}/${t.L('day', 'ថ្ងៃ')})`
                                : t.L('Free Plan', 'គម្រោងឥតគិតថ្លៃ')}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[14px] leading-relaxed text-fg">
                            {msg.errorDetail ||
                              t.L(
                                'Too many requests. Try again later or check your plan.',
                                'មានសំណើច្រើនពេក។ សូមព្យាយាមម្ដងទៀតនៅពេលក្រោយ ឬពិនិត្យគម្រោងរបស់អ្នក។',
                              )}
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <Link
                              href="/billing"
                              className="v2-press inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-[13.5px] font-semibold text-on-accent shadow-sm"
                            >
                              <IconSparkles size={15} />
                              {t.L('Upgrade Plan (Bakong KHQR)', 'ដំឡើងគម្រោង (Bakong KHQR)')}
                            </Link>
                            {!session && (
                              <Link
                                href="/sign-in"
                                className="v2-press inline-flex min-h-10 items-center rounded-xl bg-surface/90 px-4 text-[13.5px] font-semibold text-fg"
                              >
                                {t.L('Sign in', 'ចូលគណនី')}
                              </Link>
                            )}
                          </div>
                        </div>
                      ) : msg.error ? (
                        <p className="text-[var(--lvc-red)]">
                          {msg.errorDetail ||
                            t.L('Could not reach the AI advisor. Please try again.', 'មិនអាចភ្ជាប់ទៅជំនួយការ AI បានទេ។ សូមព្យាយាមម្ដងទៀត។')}
                        </p>
                      ) : (
                        <p className="text-fg2">{t.L('Thinking…', 'កំពុងគិត…')}</p>
                      )}

                      {msg.streaming && msg.text && (
                        <span
                          aria-hidden="true"
                          className="ml-1 inline-block h-4 w-1.5 align-middle rounded-full bg-accent motion-safe:animate-pulse"
                        />
                      )}

                      {!msg.streaming &&
                        msgIndex === messages.length - 1 &&
                        (() => {
                          const clarifyKind = detectClarificationKind(msg.text);
                          if (!clarifyKind) return null;
                          return (
                            <QuickClarifyCard
                              kind={clarifyKind}
                              crops={crops.data ?? []}
                              lang={lang}
                              t={t}
                              disabled={busy}
                              onSubmit={(reply, cropCode) => {
                                if (cropCode) setSelectedCrop(cropCode);
                                void sendQuestion(reply, cropCode);
                              }}
                            />
                          );
                        })()}

                      {showCitations && msg.sources && msg.sources.length > 0 && (
                        <SourceCitations sources={msg.sources} />
                      )}
                    </div>
                  </div>
                ),
              )}
              <div ref={bottomRef} />
            </div>
          )}

          {/* Composer Card */}
          <div className="mx-auto w-full max-w-5xl space-y-4">
            <form
              onSubmit={handleSubmit}
              className="rounded-[24px] border border-hair bg-surface/85 p-3 shadow-[0_8px_28px_-12px_rgb(8_28_38/0.18)] backdrop-blur-xl transition-colors focus-within:border-accent"
            >
              {imagePreview && (
                <div className="mb-2 inline-flex items-center gap-2 rounded-xl bg-well p-1.5 pr-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="" className="size-10 rounded-lg object-cover" />
                  <span className="max-w-[160px] truncate text-[12px] font-medium text-fg">
                    {imageFile?.name}
                  </span>
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label={t.L('Remove image', 'ដករូបភាពចេញ')}
                    className="grid size-6 place-items-center rounded-full hover:bg-fg/10"
                  >
                    <IconClose size={14} />
                  </button>
                </div>
              )}
            {imageError && <p role="alert" className="px-2 py-1 text-sm text-fg">{imageError}</p>}
              <div className="flex items-start gap-2 px-1">
                <IconSparkles size={18} className="mt-2 shrink-0 text-accent" />
                <textarea
                  aria-label={t.L('Ask a question', 'សួរសំណួរ')}
                  rows={isEmpty ? 3 : 2}
                  maxLength={MAX_QUESTION}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    isEmpty
                      ? t.L(
                          'Ask AI a weather or farming question, or attach a crop photo…',
                          'សួរជំនួយការ AI អំពីអាកាសធាតុ ដំណាំ ឬផ្ទុករូបភាពស្លឹកដំណាំ…',
                        )
                      : t.L('Ask a follow-up question…', 'សួរសំណួរបន្ត…')
                  }
                  className="w-full resize-none bg-transparent py-1.5 text-[15px] leading-relaxed text-fg placeholder:text-fg2 focus:outline-none"
                />
              </div>
              {input.length >= MAX_QUESTION * 0.8 && (
                <p role="status" className="text-right text-[12px] text-fg2">
                  {t.digits(input.length)} / {t.digits(MAX_QUESTION)}
                </p>
              )}

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-hair pt-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="v2-press inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-well px-3 text-[13px] font-medium text-fg hover:bg-fg/10"
                  >
                    <IconPaperclip size={15} />
                    {t.L('Attach', 'ភ្ជាប់រូប')}
                  </button>

                  <GlassSelect
                    compact
                    up
                    ariaLabel={t.L('Crop context', 'ប្រភេទដំណាំ')}
                    value={selectedCrop}
                    onChange={setSelectedCrop}
                    className="min-w-[180px]"
                    options={[
                      { value: '', label: t.L('Auto-detect crop', 'ស្វែងរកដំណាំស្វ័យប្រវត្តិ') },
                      ...(crops.data ?? []).map((c) => ({
                        value: c.code,
                        label: lang === 'kh' ? c.nameKh : c.nameEn,
                      })),
                    ]}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-fg2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={showCitations}
                      onClick={() => setShowCitations((v) => !v)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        showCitations ? 'bg-accent' : 'bg-hair'
                      }`}
                    >
                      <span
                        className={`inline-block size-3.5 transform rounded-full bg-white transition-transform ${
                          showCitations ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    {t.L('Citation', 'ប្រភពយោង')}
                  </label>
                {busy ? (
                  <button type="button" onClick={() => abortRef.current?.abort()}
                    className="min-h-11 rounded-full bg-fg px-4 text-sm text-page">
                    {t.L('Stop', 'បញ្ឈប់')}
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={busy || (!input.trim() && !imageFile)}
                    aria-label={t.L('Send', 'ផ្ញើ')}
                    className="v2-press grid size-11 place-items-center rounded-full bg-fg text-page transition-opacity disabled:opacity-40"
                  >
                    <IconArrowUp size={17} />
                  </button>
                )}
                </div>
              </div>
            </form>

            {isEmpty && (
              <div>
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-fg2">
                  {t.L('Get started with an example below', 'ចាប់ផ្ដើមជាមួយឧទាហរណ៍ខាងក្រោម')}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {examples.map(({ icon: Icon, text }) => (
                    <button
                      key={text}
                      type="button"
                      onClick={() => void sendQuestion(text)}
                      className="v2-press flex min-h-[116px] flex-col justify-between rounded-2xl border border-hair bg-well/80 p-3.5 text-left transition-colors hover:bg-surface/90"
                    >
                      <span className="line-clamp-3 text-[13.5px] leading-snug text-fg">{text}</span>
                      <Icon size={17} className="mt-3 text-fg2" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
