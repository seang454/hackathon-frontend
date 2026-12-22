'use client';

import { PageHeader } from '@/components/layout/PageHeader';
import { useLanguage } from '@/providers/LanguageProvider';

export default function CropPredictionPage() {
  const { t } = useLanguage();

  return (
    <PageHeader title={t.L('Crop Prediction', 'ការព្យាករណ៍ដំណាំ')}>
      {t.L(
        'Crop predictions will appear here once a prediction source is connected.',
        'ការព្យាករណ៍ដំណាំនឹងបង្ហាញនៅទីនេះ ពេលភ្ជាប់ប្រភពទិន្នន័យព្យាករណ៍រួច។',
      )}
    </PageHeader>
  );
}
