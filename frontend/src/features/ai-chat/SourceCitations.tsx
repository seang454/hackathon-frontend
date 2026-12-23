'use client';
import { IconOpen } from '@/components/ui/Icons';
import { env } from '@/config/env';
import { useLanguage } from '@/providers/LanguageProvider';

interface ParsedSource {
  raw: string;
  title: string;
  displayTitle: string;
  page: string | null;
  provider: string;
  href: string;
}

function parseSource(raw: string): ParsedSource {
  const pageMatch = raw.match(/\s*\(p\.(\d+)\)\s*$/i);
  const page = pageMatch ? pageMatch[1] : null;
  const title = raw.replace(/\s*\(p\.\d+\)\s*$/i, '').trim();

  let provider = 'PDF';
  let displayTitle = title;
  if (/^odc\s+/i.test(title)) {
    provider = 'ODC';
    displayTitle = title.replace(/^odc\s+/i, '');
  } else if (/^odm\s+/i.test(title)) {
    provider = 'ODM';
    displayTitle = title.replace(/^odm\s+/i, '');
  } else if (/^worldbank\s+/i.test(title)) {
    provider = 'World Bank';
    displayTitle = title.replace(/^worldbank\s+/i, '');
  } else if (/^openalex\s+/i.test(title)) {
    provider = 'OpenAlex';
    displayTitle = title.replace(/^openalex\s+/i, '');
  } else if (/^fao\s+/i.test(title)) {
    provider = 'FAO';
    displayTitle = title.replace(/^fao\s+/i, '');
  }

  const href = `${env.apiUrl}/ai/sources/pdf?title=${encodeURIComponent(title)}${page ? `#page=${page}` : ''}`;
  return { raw, title, displayTitle, page, provider, href };
}

/** Clickable PDF citation cards that open the real MinIO-stored PDF at the exact cited page. */
export function SourceCitations({ sources, compact = false }: { sources: string[]; compact?: boolean }) {
  const { t } = useLanguage();
  if (!sources.length) return null;

  const parsed = sources.map(parseSource);

  return (
    <div className="mt-3.5 border-t border-hair pt-3">
      <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-fg2">
        {t.L('Referenced PDF reports (click to open)', 'ឯកសារ PDF ដែលបានយោង (ចុចដើម្បីបើកមើល)')}
      </p>
      <div className={compact ? 'grid gap-1.5' : 'grid gap-2 sm:grid-cols-2'}>
        {parsed.map((item) => (
          <a
            key={item.raw}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="v2-press group flex items-start gap-2.5 rounded-xl border border-hair bg-surface/85 px-3 py-2.5 text-left transition-colors hover:border-accent hover:bg-surface"
          >
            <span className="mt-0.5 shrink-0 rounded-md bg-accent/12 px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide text-accent">
              {item.provider}
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 block text-[13px] font-medium leading-snug text-fg group-hover:text-accent">
                {item.displayTitle}
              </span>
              {item.page && (
                <span className="mt-0.5 block text-[11.5px] text-fg2">
                  {t.L(`Page ${item.page} · Open PDF`, `ទំព័រ ${t.digits(item.page)} · បើក PDF`)}
                </span>
              )}
            </span>
            <IconOpen size={15} className="mt-0.5 shrink-0 text-fg2 transition-colors group-hover:text-accent" />
          </a>
        ))}
      </div>
    </div>
  );
}
