import { Share } from 'react-native';

import { t } from '@/lib/i18n/t';

import type { ResolvedPlaceDetails } from './guideText';

export function buildPlaceShareMessage(details: ResolvedPlaceDetails): string {
  const highlight = details.history?.unusual ?? details.description;
  const lines = [`${details.name} (${details.address})`, highlight];
  if (details.tips) {
    lines.push(`${t('place.tipPrefix')} : ${details.tips}`);
  }
  if (details.url) {
    lines.push(details.url);
  }
  return lines.join('\n\n');
}

export async function sharePlace(details: ResolvedPlaceDetails): Promise<void> {
  const message = buildPlaceShareMessage(details);
  await Share.share({ title: details.name, message });
}
