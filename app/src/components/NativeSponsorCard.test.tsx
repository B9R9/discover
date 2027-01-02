import type { NativeSponsor } from '@discover/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { NativeSponsorCard } from './NativeSponsorCard';

const SPONSOR: NativeSponsor = {
  id: 'hel-local-design',
  cityId: 'helsinki',
  title: 'Design District Helsinki',
  subtitle: 'Local independent ateliers and galleries.',
  ctaLabel: 'Discover',
  url: 'https://www.designdistrict.fi/',
  badge: 'Sponsorisé',
};

describe('NativeSponsorCard', () => {
  it('renders clearly labeled sponsored card and opens URL on press', async () => {
    const spy = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    await render(<NativeSponsorCard sponsor={SPONSOR} visible />);

    expect(screen.getByText('SPONSORISÉ')).toBeTruthy();
    expect(screen.getByText('Design District Helsinki')).toBeTruthy();
    await fireEvent.press(screen.getByRole('link'));
    expect(spy).toHaveBeenCalledWith('https://www.designdistrict.fi/');
    spy.mockRestore();
  });

  it('renders nothing when hidden after a purchase', async () => {
    const { toJSON } = await render(<NativeSponsorCard sponsor={SPONSOR} visible={false} />);
    expect(toJSON()).toBeNull();
  });
});
