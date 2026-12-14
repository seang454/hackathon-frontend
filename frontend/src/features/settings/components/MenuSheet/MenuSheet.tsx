'use client';
import { useState, type ReactNode } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useDisplay } from '@/providers/DisplayProvider';
import { Sheet } from '@/components/ui/Sheet';
import { Segmented } from '@/components/ui/Segmented';
import { IconChevronRight } from '@/components/ui/Icons';

/** Theme, sky motion, sign in and drills. */
export function MenuSheet({ open, onClose, onDrills }: { open: boolean; onClose: () => void; onDrills: () => void }) {
  const { t } = useLanguage();
  const { theme, setTheme, skyMotion, setSkyMotion } = useDisplay();
  const [signIn, setSignIn] = useState(false);
  return (
    <Sheet open={open} onClose={onClose} title={t.L('Display and more', 'ការបង្ហាញ និងផ្សេងៗ')}>
      <div className="space-y-3">
        <Group title={t.L('Colours', 'ពណ៌')}>
          <Segmented
            label={t.L('Colours', 'ពណ៌')}
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'auto', label: t.L('Same as device', 'តាមឧបករណ៍') },
              { value: 'light', label: t.L('Light', 'ភ្លឺ') },
              { value: 'dark', label: t.L('Dark', 'ងងឹត') },
            ]}
          />
        </Group>
        <Group title={t.L('Moving sky', 'មេឃមានចលនា')}>
          <Segmented
            label={t.L('Moving sky', 'មេឃមានចលនា')}
            value={skyMotion ? 'on' : 'off'}
            onChange={(v) => setSkyMotion(v === 'on')}
            options={[
              { value: 'on', label: t.L('On', 'បើក') },
              { value: 'off', label: t.L('Still', 'នៅស្ងៀម') },
            ]}
          />
        </Group>
        <div className="overflow-hidden rounded-2xl bg-surface">
          <Row onClick={onDrills}>{t.L('Storm and heat drills', 'សមយុទ្ធព្យុះ និងកម្ដៅ')}</Row>
          <div className="border-t border-hair lg:hidden">
            <Row onClick={() => setSignIn(true)}>{t.L('Sign in', 'ចូលគណនី')}</Row>
            {signIn && (
              <p role="status" className="px-4 pb-4 text-[14px] text-fg2">
                {t.L('Sign in is coming later. Accounts are not part of this prototype yet.', 'ការចូលគណនីនឹងមាននៅពេលក្រោយ។ គំរូនេះមិនទាន់មានគណនីទេ។')}
              </p>
            )}
          </div>
        </div>
      </div>
    </Sheet>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-surface p-4">
      <h3 className="mb-2 text-[15px] font-medium">{title}</h3>
      {children}
    </section>
  );
}

function Row({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-13 w-full items-center justify-between gap-3 px-4 text-left text-[15px] font-medium hover:bg-well">
      {children}
      <IconChevronRight size={18} className="text-fg2" />
    </button>
  );
}
