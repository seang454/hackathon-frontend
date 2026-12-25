import { AnimatedNumber } from '@/components/motion';
import { AVERAGE_SOURCE, daysSince, EXCHANGE, income, parseAmount, priceOptions, toUsd } from '@/lib/domain/cropIncome';
import { useLanguage } from '@/providers/LanguageProvider';

/** What the farmer typed. Null means the box is untouched and still shows the reference number. */
export interface IncomeDraft {
  priceId: string | null;
  harvest: string | null;
  price: string | null;
  cost: string;
}
export const EMPTY_INCOME: IncomeDraft = { priceId: null, harvest: null, price: null, cost: '' };

interface Props {
  crop: { code: string; nameEn: string };
  area: number;
  draft: IncomeDraft;
  onChange: (draft: IncomeDraft) => void;
}

/** Harvest x price, in riel and dollars. It multiplies the numbers in the boxes and predicts nothing. */
export function IncomeCalculator({ crop, area, draft, onChange }: Props) {
  const { t } = useLanguage();
  const now = Date.now();
  const options = priceOptions(crop, now);
  const option = options.find((o) => o.id === draft.priceId) ?? options[0];
  const average = option?.averageKgPerHa ? Math.round(option.averageKgPerHa * area) : null;

  const harvestText = draft.harvest ?? (average === null ? '' : String(average));
  const priceText = draft.price ?? (option ? String(option.low) : '');
  const [kg, price, cost] = [harvestText, priceText, draft.cost].map(parseAmount);
  const result = income(kg, price, cost);
  const usesAverage = draft.harvest === null && average !== null;
  const age = option ? daysSince(option.date, now) : 0;

  const ha = t.num(area, Number.isInteger(area) ? 0 : 2);
  const riel = (n: number) => `${t.num(Math.round(n))} ៛`;
  const usd = (n: number) => `$${t.num(toUsd(n), Math.abs(toUsd(n)) < 100 ? 2 : 0)}`;
  const day = (iso: string) => `${t.dayMonth(iso)} ${t.digits(iso.slice(0, 4))}`;
  const single = option?.low === option?.high;
  const range = option && (single ? t.num(option.low) : `${t.num(option.low)}–${t.num(option.high)}`);

  return (
    <div className="space-y-4 text-[15px] leading-relaxed">
      <p className="text-[14px] text-fg2 print:hidden">
        {t.L(
          'Type your own harvest and today’s price from your buyer. The value changes at once.',
          'សូមបញ្ចូលបរិមាណផលរបស់អ្នក និងតម្លៃថ្ងៃនេះពីអ្នកទិញ។ ចំណូលនឹងប្ដូរភ្លាមៗ។',
        )}
      </p>

      {options.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-[14px] font-medium">{t.L('What do you sell?', 'តើអ្នកលក់អ្វី?')}</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((o) => {
              const on = o.id === option.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange({ ...draft, priceId: o.id, price: null })}
                  className={`v2-press min-h-10 rounded-full border px-4 text-[13.5px] font-medium leading-relaxed transition-colors ${
                    on ? 'border-accent bg-accent text-on-accent' : 'border-hair bg-surface text-fg hover:border-accent/50 print:hidden'
                  }`}
                >
                  {t.pick(o.label)}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Amount
          id="income-harvest"
          label={t.L('Harvest to sell', 'ផលដែលត្រូវលក់')}
          unit={t.L('kg', 'គ.ក្រ')}
          value={harvestText}
          bad={Number.isNaN(kg)}
          onChange={(harvest) => onChange({ ...draft, harvest })}
          hint={
            usesAverage
              ? t.L(
                  `Cambodia average, not your field: ${t.num(option.averageKgPerHa)} kg per hectare × ${ha} ha`,
                  `មធ្យមភាគទូទាំងកម្ពុជា មិនមែនដីរបស់អ្នកទេ៖ ${t.num(option.averageKgPerHa)} គ.ក្រ ក្នុងមួយហិកតា × ${ha} ហិកតា`,
                )
              : average === null
                ? t.L('We have no official average for this product, so this box starts empty.', 'យើងមិនមានមធ្យមភាគផ្លូវការសម្រាប់ផលនេះទេ ដូច្នេះប្រអប់នេះទុកទទេ។')
                : null
          }
          onReset={draft.harvest !== null && average !== null ? () => onChange({ ...draft, harvest: null }) : undefined}
          resetLabel={t.L('Use the Cambodia average', 'ប្រើមធ្យមភាគកម្ពុជា')}
        />
        <Amount
          id="income-price"
          label={t.L('Price from your buyer', 'តម្លៃពីអ្នកទិញ')}
          unit={t.L('៛ per kg', '៛/គ.ក្រ')}
          value={priceText}
          bad={Number.isNaN(price)}
          onChange={(next) => onChange({ ...draft, price: next })}
          hint={
            option
              ? t.L(
                  `Reported price: ${range} ៛ on ${day(option.date)} (${t.pick(option.where)}).${single ? '' : ' We start with the lowest.'}`,
                  `តម្លៃដែលបានផ្សាយ៖ ${range} ៛ ថ្ងៃទី ${day(option.date)} (${t.pick(option.where)})។${single ? '' : ' យើងចាប់ផ្ដើមពីតម្លៃទាបបំផុត។'}`,
                )
              : t.L('We found no recent price with a source, so this box starts empty.', 'យើងរកមិនឃើញតម្លៃថ្មីដែលមានប្រភពទេ ដូច្នេះប្រអប់នេះទុកទទេ។')
          }
          onReset={draft.price !== null && option ? () => onChange({ ...draft, price: null }) : undefined}
          resetLabel={t.L('Use the reported price', 'ប្រើតម្លៃដែលបានផ្សាយ')}
        />
        <Amount
          id="income-cost"
          label={t.L('All your costs (optional)', 'ចំណាយទាំងអស់ (មិនបង្ខំ)')}
          unit="៛"
          value={draft.cost}
          bad={Number.isNaN(cost)}
          onChange={(next) => onChange({ ...draft, cost: next })}
          hint={t.L('Seed, fertilizer, fuel, workers, land rent.', 'ពូជ ជី ប្រេង កម្លាំងពលកម្ម និងថ្លៃជួលដី។')}
        />
      </div>

      {option && age > 30 && draft.price === null && (
        <p role="note" className="rounded-2xl bg-[var(--lvb-yellow)] px-4 py-3 text-[14px] text-[var(--lvc-yellow)]">
          {t.L(
            `This price is ${t.num(age)} days old. Ask your buyer for today’s price and type it in.`,
            `តម្លៃនេះមានអាយុ ${t.num(age)} ថ្ងៃហើយ។ សូមសួរតម្លៃថ្ងៃនេះពីអ្នកទិញ រួចបញ្ចូលវា។`,
          )}
        </p>
      )}

      <div aria-live="polite" className="rounded-2xl border border-hair bg-well p-4 sm:p-5">
        {result ? (
          <>
            <p className="text-[14px] font-medium text-fg2">
              {usesAverage
                ? t.L('Example with the Cambodia average harvest', 'ឧទាហរណ៍ ដោយប្រើទិន្នផលមធ្យមនៅកម្ពុជា')
                : t.L('Harvest value with your numbers', 'តម្លៃផលតាមលេខរបស់អ្នក')}
            </p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-3 font-semibold">
              <AnimatedNumber value={riel(result.valueKhr)} className="text-[26px] leading-relaxed text-accent sm:text-[30px]" />
              <AnimatedNumber value={`≈ ${usd(result.valueKhr)}`} className="text-[18px] leading-relaxed text-fg" />
            </p>
            <p className="text-[14px] text-fg2 tabular-nums">
              {t.L(`${t.num(kg)} kg × ${t.num(price)} ៛`, `${t.num(kg)} គ.ក្រ × ${t.num(price)} ៛`)}
            </p>
            {result.profitKhr !== null && (
              <dl className="mt-3 grid gap-2 border-t border-hair pt-3 sm:grid-cols-2">
                <div>
                  <dt className="text-[13px] text-fg2">
                    {result.profitKhr < 0 ? t.L('Loss after costs', 'ខាតក្រោយដកចំណាយ') : t.L('Left after costs', 'នៅសល់ក្រោយដកចំណាយ')}
                  </dt>
                  <dd className={`font-semibold tabular-nums ${result.profitKhr < 0 ? 'text-[var(--lvc-red)]' : 'text-fg'}`}>
                    {riel(Math.abs(result.profitKhr))} ≈ {usd(Math.abs(result.profitKhr))}
                  </dd>
                </div>
                {result.breakEvenKhr !== null && (
                  <div>
                    <dt className="text-[13px] text-fg2">{t.L('Price that just pays your costs', 'តម្លៃដែលគ្រាន់តែរួចដើម')}</dt>
                    <dd className="font-semibold tabular-nums">
                      {t.num(Math.ceil(result.breakEvenKhr))} {t.L('៛ per kg', '៛/គ.ក្រ')}
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </>
        ) : (
          <p className="text-fg2">{t.L('Type your harvest and the price to see the value.', 'សូមបញ្ចូលបរិមាណផល និងតម្លៃ ដើម្បីមើលចំណូល។')}</p>
        )}
      </div>

      <div className="space-y-1 text-[13px] text-fg2">
        <p>
          {t.L(
            'This only multiplies the numbers above. It does not forecast your harvest or promise a price: variety, moisture and quality change both.',
            'នេះគ្រាន់តែជាការគុណលេខខាងលើប៉ុណ្ណោះ។ វាមិនព្យាករណ៍ទិន្នផល ឬធានាតម្លៃទេ៖ ពូជ សំណើម និងគុណភាពធ្វើឲ្យទាំងពីរប្ដូរ។',
          )}
        </p>
        {option && (
          <p>
            {t.L('Price source: ', 'ប្រភពតម្លៃ៖ ')}
            <Source href={option.url}>{t.pick(option.source)}</Source>
          </p>
        )}
        {average !== null && (
          <p>
            {t.L('Average source: ', 'ប្រភពមធ្យមភាគ៖ ')}
            <Source href={AVERAGE_SOURCE.url}>{t.pick(AVERAGE_SOURCE.label)}</Source>
            {t.L('. It does not state the moisture of the harvest.', '។ ឯកសារនេះមិនបានបញ្ជាក់សំណើមនៃផលទេ។')}
          </p>
        )}
        <p>
          {t.L('Exchange rate: ', 'អត្រាប្ដូរប្រាក់៖ ')}
          <Source href={EXCHANGE.url}>
            {t.L(
              `$1 = ${t.num(EXCHANGE.rielPerUsd)} ៛, National Bank of Cambodia, ${day(EXCHANGE.date)}`,
              `$${t.num(1)} = ${t.num(EXCHANGE.rielPerUsd)} ៛ ធនាគារជាតិនៃកម្ពុជា ${day(EXCHANGE.date)}`,
            )}
          </Source>
        </p>
      </div>
    </div>
  );
}

function Source({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-accent underline underline-offset-2 [overflow-wrap:anywhere]">
      {children}
    </a>
  );
}

interface AmountProps {
  id: string;
  label: string;
  unit: string;
  value: string;
  bad: boolean;
  onChange: (value: string) => void;
  hint: string | null;
  onReset?: () => void;
  resetLabel?: string;
}

function Amount({ id, label, unit, value, bad, onChange, hint, onReset, resetLabel }: AmountProps) {
  const { t } = useLanguage();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-[14px] font-medium">{label}</label>
      <span className={`flex min-h-12 items-center gap-2 rounded-xl border bg-surface px-3.5 ${bad ? 'border-[var(--lvc-red)]' : 'border-hair'}`}>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={18}
          value={value}
          onChange={(e) => onChange(e.currentTarget.value)}
          aria-invalid={bad || undefined}
          aria-describedby={`${id}-hint`}
          className="min-h-12 min-w-0 flex-1 bg-transparent text-[17px] font-medium text-fg tabular-nums"
        />
        <span className="shrink-0 text-[13px] text-fg2">{unit}</span>
      </span>
      <p id={`${id}-hint`} className={`mt-1.5 text-[13px] ${bad ? 'text-[var(--lvc-red)]' : 'text-fg2'}`}>
        {bad ? t.L('Type a number, for example 1150.', 'សូមបញ្ចូលជាលេខ ឧទាហរណ៍ ១១៥០។') : hint}
      </p>
      {onReset && (
        <button type="button" onClick={onReset} className="mt-1 min-h-8 text-[13px] font-medium text-accent underline underline-offset-2 print:hidden">
          {resetLabel}
        </button>
      )}
    </div>
  );
}
