import { env } from '@/config/env';

export class AiStreamError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'AiStreamError';
  }
}

export interface AiStreamMeta {
  locationCode?: string;
  locationNameEn?: string;
  locationNameKh?: string;
  cropCode?: string;
  modelUsed?: string;
  sources?: string[];
}

export interface AiStreamRequest {
  code?: string;
  crop?: string;
  question: string;
  /** Earlier messages of this chat. Sent on its own so it never uses up the question length. */
  history?: string;
  image?: File | null;
  token?: string;
  signal?: AbortSignal;
  onMeta?: (meta: AiStreamMeta) => void;
  onChunk: (text: string) => void;
  onDone?: (meta: AiStreamMeta) => void;
}

/** Streams token-by-token responses from POST /api/v1/ai/ask-stream (Server-Sent Events). */
export async function streamAiAsk({
  code,
  crop,
  question,
  history,
  image,
  token,
  signal,
  onMeta,
  onChunk,
  onDone,
}: AiStreamRequest): Promise<void> {
  const body = new FormData();
  if (code) body.set('code', code);
  if (crop) body.set('crop', crop);
  if (question) body.set('question', question);
  if (history) body.set('history', history);
  if (image) body.set('image', image);

  const headers: Record<string, string> = { Accept: 'text/event-stream' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const attemptFetch = () =>
    fetch(`${env.apiUrl}/ai/ask-stream`, {
      method: 'POST',
      body,
      headers,
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(130000)]) : AbortSignal.timeout(130000),
    });

  let res = await attemptFetch();

  // Retry once automatically on transient 503 (upstream AI busy / pod restart)
  if (res.status === 503 && !signal?.aborted) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 1800);
      signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true },
      );
    });
    res = await attemptFetch();
  }

  if (!res.ok || !res.body) {
    let message = `AI request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { detail?: string; message?: string };
      if (errBody.detail) message = errBody.detail;
      else if (errBody.message) message = errBody.message;
    } catch {
      /* non-JSON error */
    }
    throw new AiStreamError(message, res.status);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let complete = false;

  const processBlock = (block: string) => {
    const lines = block.split(/\r?\n/);
    let ev = 'message';
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith('event:')) {
        ev = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (!dataLines.length) return;
    const raw = dataLines.join('\n');
    try {
      const payload = JSON.parse(raw) as Record<string, unknown>;
      if (ev === 'done' || ev === 'partial') complete = true;
      if (ev === 'meta') {
        onMeta?.(payload as AiStreamMeta);
      } else if (ev === 'chunk') {
        if (typeof payload.text === 'string') onChunk(payload.text);
      } else if (ev === 'done') {
        onDone?.(payload as AiStreamMeta);
      } else if (ev === 'partial') {
        onChunk('\n\n_⚠️ ' + (typeof payload.message === 'string' ? payload.message : 'Response interrupted. Please retry.') + '_');
        onDone?.(payload as AiStreamMeta);
      } else if (ev === 'error') {
        throw new Error(typeof payload.message === 'string' ? payload.message : 'AI stream error');
      }
    } catch (e) {
      if (e instanceof SyntaxError) throw new AiStreamError('Invalid AI response', 502);
      throw e;
    }
  };

  try {
    while (!complete) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      let match = /\r?\n\r?\n/.exec(buffer);
      while (match && !complete) {
        const block = buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + match[0].length);
        processBlock(block);
        match = /\r?\n\r?\n/.exec(buffer);
      }
      if (done) {
        if (!complete && buffer.trim()) processBlock(buffer);
        if (!complete) throw new AiStreamError('AI response interrupted. Please retry.', 502);
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
