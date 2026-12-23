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
  if (image) body.set('image', image);

  const headers: Record<string, string> = { Accept: 'text/event-stream' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${env.apiUrl}/ai/ask-stream`, {
    method: 'POST',
    body,
    headers,
    signal,
  });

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
  let eventName = 'message';

  const processBlock = (block: string) => {
    const lines = block.split(/\r?\n/);
    let ev = eventName;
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
      if (ev === 'error') throw e;
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let match = /\r?\n\r?\n/.exec(buffer);
    while (match) {
      const block = buffer.slice(0, match.index).trim();
      buffer = buffer.slice(match.index + match[0].length);
      if (block) processBlock(block);
      eventName = 'message';
      match = /\r?\n\r?\n/.exec(buffer);
    }
  }
  if (buffer.trim()) processBlock(buffer.trim());
}
