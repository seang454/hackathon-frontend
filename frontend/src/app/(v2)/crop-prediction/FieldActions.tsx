import Link from 'next/link';
import { IconCheck, IconPin, IconSend, IconTable } from '@/components/ui/Icons';
import { telegramShareUrl } from '@/lib/domain/fieldMessage';
import { useLanguage } from '@/providers/LanguageProvider';

export type SaveState = 'idle' | 'busy' | 'saved' | 'limit' | 'login' | 'other';

const button =
  'v2-press inline-flex min-h-10 items-center gap-2 rounded-full border border-hair bg-surface px-4 text-[13.5px] font-medium leading-relaxed text-fg transition-colors hover:border-accent/50 disabled:opacity-60';

interface Props {
  signedIn: boolean;
  /** Warnings and the forecast page work per commune, so a wider place cannot be saved. */
  hasCommune: boolean;
  save: SaveState;
  onSave: () => void;
  shareText: string;
  onPrint: () => void;
}

export function FieldActions({ signedIn, hasCommune, save, onSave, shareText, onPrint }: Props) {
  const { t } = useLanguage();
  const link = 'font-medium text-accent underline underline-offset-2';
  return (
    <div className="mt-3 print:hidden">
      <div className="flex flex-wrap gap-2">
        {signedIn && hasCommune ? (
          <button type="button" className={button} disabled={save === 'busy' || save === 'saved'} onClick={onSave}>
            {save === 'saved' ? <IconCheck size={16} /> : <IconPin size={16} />}
            {save === 'saved' ? t.L('Saved', 'បានរក្សាទុក') : save === 'busy' ? t.L('Saving…', 'កំពុងរក្សាទុក…') : t.L('Save this field', 'រក្សាទុកដីនេះ')}
          </button>
        ) : (
          !signedIn && (
            <Link href="/sign-in" className={button}>
              <IconPin size={16} />
              {t.L('Sign in to save this field', 'ចូលគណនី ដើម្បីរក្សាទុកដីនេះ')}
            </Link>
          )
        )}
        <button
          type="button"
          className={button}
          onClick={() => window.open(telegramShareUrl(`${window.location.origin}/crop-prediction`, shareText), '_blank', 'noopener,noreferrer')}
        >
          <IconSend size={16} />
          {t.L('Share on Telegram', 'ចែករំលែកតាម Telegram')}
        </button>
        <button type="button" className={button} onClick={onPrint}>
          <IconTable size={16} />
          {t.L('Print or save PDF', 'បោះពុម្ព ឬរក្សាទុក PDF')}
        </button>
      </div>
      <div role="status" className="text-[13px] leading-relaxed text-fg2">
        {signedIn && !hasCommune && (
          <p className="mt-2">{t.L('To save this field, choose its commune on the map first.', 'ដើម្បីរក្សាទុកដីនេះ សូមជ្រើសឃុំ/សង្កាត់លើផែនទីជាមុន។')}</p>
        )}
        {save === 'saved' && (
          <p className="mt-2">
            {t.L('To get warnings for this place on Telegram or email, ', 'ដើម្បីទទួលការព្រមានសម្រាប់ទីនេះតាម Telegram ឬអ៊ីមែល ')}
            <Link href="/sign-in" className={link}>{t.L('turn them on in your account', 'សូមបើកវាក្នុងគណនីរបស់អ្នក')}</Link>
            {t.L('.', '។')}
          </p>
        )}
        {save === 'limit' && (
          <p className="mt-2">
            {t.L('Your plan has no free place left. Remove one in ', 'គម្រោងរបស់អ្នកអស់កន្លែងរក្សាទុកហើយ។ សូមលុបទីតាំងមួយក្នុង')}
            <Link href="/sign-in" className={link}>{t.L('your account', 'គណនីរបស់អ្នក')}</Link>
            {t.L(' or see the ', ' ឬមើល')}
            <Link href="/billing" className={link}>{t.L('plans', 'គម្រោង')}</Link>
            {t.L('.', '។')}
          </p>
        )}
        {save === 'login' && (
          <p className="mt-2 text-[var(--lvc-red)]">
            {t.L('Your sign-in has ended. ', 'ការចូលគណនីបានផុតកំណត់។ ')}
            <Link href="/sign-in" className={link}>{t.L('Sign in again', 'ចូលម្ដងទៀត')}</Link>
          </p>
        )}
        {save === 'other' && (
          <p className="mt-2 text-[var(--lvc-red)]">{t.L('The field was not saved. Please try again.', 'មិនបានរក្សាទុកដីនេះទេ។ សូមព្យាយាមម្ដងទៀត។')}</p>
        )}
      </div>
    </div>
  );
}
