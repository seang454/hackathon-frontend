'use client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { IconPin } from '@/components/ui/Icons';
import type { WeatherState } from '@/providers/WeatherProvider';
import { SkyText } from '@/features/sky';
import s from './PlaceHeader.module.css';

/** Place name and today's forecast, set straight on the sky. The bottom of this block is left open for the landscape. */
export function PlaceHeader({ home, onChangePlace }: { home: WeatherState; onChangePlace: () => void }) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const { commune: c, today, condition, scene, drill } = home;

  return (
    <SkyText scene={scene} className={s.header} label={t.L('Your place and today', 'ទីតាំងរបស់អ្នក និងថ្ងៃនេះ')}>
      <div className="flex items-start justify-between gap-3">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={c?.code ?? 'none'}
            className="min-w-0"
            initial={{ opacity: 0, y: reduce ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            // The old words are gone before the new ones show, so two names never sit on top of each other.
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            transition={reduce ? { duration: 0.15, delay: 0.08 } : { type: 'spring', bounce: 0, duration: 0.4, delay: 0.08 }}
          >
            <h1 className="text-[28px] font-semibold leading-[1.45] tracking-[-0.01em] lg:text-[38px]">
              {c ? t.pick(c) : home.communeError ? t.L('Place not loaded', 'មិនអាចបើកទីតាំងបាន') : t.L('Loading your place…', 'កំពុងបើកទីតាំង…')}
            </h1>
            <p className="text-[15px] font-medium leading-relaxed lg:text-[17px]">{c ? (t.pick(c.district) === t.pick(c.province) ? t.L(`${c.province.en} province`, `ខេត្ត${c.province.kh}`) : `${t.pick(c.district)}, ${t.pick(c.province)}`) : ' '}</p>
          </motion.div>
        </AnimatePresence>
        <button type="button" onClick={home.communeError ? home.retryCommune : onChangePlace} className={`${s.change} v2-press`}>
          {!home.communeError && <IconPin size={18} />}
          {home.communeError ? t.L('Try again', 'សាកម្ដងទៀត') : t.L('Change', 'ប្ដូរទីតាំង')}
        </button>
      </div>

      <div className="mt-2 lg:mt-5">
        {condition && today ? (
          <motion.div key={`${c?.code}-${home.scenario}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
            <p className="flex items-center gap-4">
              <span className="text-[72px] font-light leading-[1.1] tracking-[-0.03em] lg:text-[104px]">{t.num(today.maxTempC)}°</span>
              <span className="text-[22px] font-medium leading-[1.4] lg:text-[28px]">
                {t.pick(condition.label)}
                <span className="block text-[14px] font-medium leading-[1.6] lg:text-[16px]">{t.L('Today’s high', 'ក្ដៅបំផុតថ្ងៃនេះ')}</span>
              </span>
            </p>
            <p className="text-[14px] font-semibold leading-[1.8]">
              {drill ? t.L('Drill numbers, not real', 'លេខសមយុទ្ធ មិនមែនពិត') : t.L('Sample forecast', 'ការព្យាករណ៍គំរូ')}
            </p>
          </motion.div>
        ) : (
          <p className="max-w-[17em] text-[20px] font-medium leading-relaxed lg:text-[24px]">
            {home.forecastLoading ? t.L('Loading today’s forecast…', 'កំពុងបើកការព្យាករណ៍ថ្ងៃនេះ…') : t.L('Today’s forecast is missing', 'គ្មានទិន្នន័យព្យាករណ៍សម្រាប់ថ្ងៃនេះ')}
          </p>
        )}
      </div>
    </SkyText>
  );
}
