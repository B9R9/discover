import { fireEvent, render, screen } from '@testing-library/react-native';

import { UnlockDestinationSheet } from './UnlockDestinationSheet';

describe('UnlockDestinationSheet', () => {
  it('offers city pack, full country pack, addon unlock and restore', async () => {
    const onBuy = jest.fn();
    const onRestore = jest.fn();
    const onPreviewAudio = jest.fn();
    const onClose = jest.fn();

    await render(
      <UnlockDestinationSheet
        visible
        cityId="helsinki"
        reason="multi_audio"
        onBuy={onBuy}
        onRestore={onRestore}
        onPreviewAudio={onPreviewAudio}
        onClose={onClose}
      />,
    );

    expect(screen.getByText(/Finlande/i)).toBeTruthy();
    expect(screen.getAllByText(/Helsinki/).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByText(/· 14,99 €/));
    expect(onBuy).toHaveBeenCalledWith('country_finland');

    await fireEvent.press(screen.getByText(/· 4,99 €/));
    expect(onBuy).toHaveBeenCalledWith('city_helsinki');

    await fireEvent.press(screen.getByText(/· 2,99 €/));
    expect(onBuy).toHaveBeenCalledWith('unlock_multi_audio');

    await fireEvent.press(screen.getByText(/Restaurer/i));
    expect(onRestore).toHaveBeenCalledTimes(1);
  });
});
