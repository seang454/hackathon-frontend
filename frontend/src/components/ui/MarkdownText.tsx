import type { ReactNode } from 'react';
import { cleanKhmerAi } from '@/lib/i18n/cleanKhmerAi';

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-fg">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key++} className="italic text-fg2">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code key={key++} className="rounded-md bg-surface/90 px-1.5 py-0.5 font-mono text-[13px] text-accent">
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

/** Clean, lightweight Markdown renderer for AI Advisor responses (headings, lists, bold, italic, code). */
export function MarkdownText({ content, className = '' }: { content: string; className?: string }) {
  const lines = cleanKhmerAi(content).split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Headings (## or ###)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      blocks.push(
        <h3
          key={blockKey++}
          className="mt-3.5 mb-1.5 flex items-center gap-2 border-b border-hair/70 pb-1 text-[15.5px] font-bold text-fg first:mt-0"
        >
          <span aria-hidden="true" className="h-4 w-1 rounded-full bg-accent" />
          <span>{renderInline(headingMatch[2])}</span>
        </h3>,
      );
      i++;
      continue;
    }

    // Unordered list (* or - or •)
    if (/^([*\-•])\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^([*\-•])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([*\-•])\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={blockKey++} className="my-2 space-y-1.5 pl-1">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-[15px] leading-[1.7] text-fg">
              <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
              <span className="min-w-0 flex-1">{renderInline(item)}</span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: { num: string; text: string }[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^(\d+)\.\s+(.*)$/);
        if (m) items.push({ num: m[1], text: m[2] });
        i++;
      }
      blocks.push(
        <ol key={blockKey++} className="my-2 space-y-2 pl-0.5">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-[15px] leading-[1.7] text-fg">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/15 text-[12px] font-bold text-accent">
                {item.num}
              </span>
              <span className="min-w-0 flex-1">{renderInline(item.text)}</span>
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Standalone bold section label like "**ការថែទាំស្រូវវស្សា៖**"
    if (/^\*\*[^*]+\*\*$/.test(trimmed)) {
      blocks.push(
        <h4 key={blockKey++} className="mt-3 mb-1 text-[15.5px] font-bold text-fg first:mt-0">
          {trimmed.slice(2, -2)}
        </h4>,
      );
      i++;
      continue;
    }

    // Regular paragraph (merge consecutive non-list lines)
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !/^([*\-•])\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^\*\*[^*]+\*\*$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={blockKey++} className="my-1.5 text-[15px] leading-[1.75] text-fg first:mt-0 last:mb-0">
        {renderInline(paraLines.join(' '))}
      </p>,
    );
  }

  return <div className={className}>{blocks}</div>;
}
