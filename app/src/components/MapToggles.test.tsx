import { render, screen } from '@testing-library/react-native';

import { GUIDE_CATEGORIES } from '@/features/places/useGuidePlaces';
import { setLanguage } from '@/lib/i18n/language';

import { MapToggles } from './MapToggles';

beforeEach(() => setLanguage('fr'));

test('stacks every map filter in a vertical column without a scroll container', async () => {
  const { container } = await render(
    <MapToggles
      activeCategories={GUIDE_CATEGORIES.map((category) => category.key)}
      availableCategories={GUIDE_CATEGORIES.map((category) => category.key)}
      onCategory={jest.fn()}
      showWalks
      onWalks={jest.fn()}
      showEvents
      onEvents={jest.fn()}
    />,
  );

  expect(container.queryAll((instance) => instance.type === 'RCTScrollView')).toHaveLength(0);
  expect(screen.getByTestId('map-toggles').props.style).toMatchObject({
    flexDirection: 'column',
  });
  expect(screen.getAllByRole('button')).toHaveLength(GUIDE_CATEGORIES.length + 2);
});
