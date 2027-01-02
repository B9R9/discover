import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { CityEventsSection } from '@/components/CityEventsSection';
import { CitySwitch } from '@/components/CitySwitch';
import { CountryCultureCard } from '@/components/CountryCultureCard';
import { FilterChip } from '@/components/FilterChip';
import { NativeSponsorCard } from '@/components/NativeSponsorCard';
import { PersonalizedEventsSection } from '@/components/PersonalizedEventsSection';
import { PlaceEvents } from '@/components/PlaceEvents';
import { PlacePageModal } from '@/components/PlacePageModal';
import { Screen } from '@/components/Screen';
import { getSetting, setSetting } from '@/db/settings';
import type { GeoPoint } from '@/db/types';
import type { City } from '@/features/city/cities';
import { useCity } from '@/features/city/useCity';
import { useCityPack } from '@/features/city/useCityPack';
import { useCityEvents } from '@/features/events/useCityEvents';
import { FEATURES } from '@/features/flags/features';
import { HOST_PICKS_KEY, MOODS, SHORT_STOPS, type Mood } from '@/features/places/guideMoods';
import { GUIDES, type GuidePlace } from '@/features/places/useGuidePlaces';
import { useEntitlements } from '@/features/purchases/useEntitlements';
import { useCitySponsor } from '@/features/purchases/useSponsors';
import { distanceMeters } from '@/lib/geo';
import { currentLanguage } from '@/lib/i18n/language';
import { fonts, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const clean = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const EMPTY_PLACES: GuidePlace[] = [];
const EMPTY_MOODS: Mood[] = [];

// Changing city starts from a clean screen: search, filters and local picks belong to one city.
export default function Explore() {
  const city = useCity();
  return <CityGuide key={city.id} city={city} />;
}

function CityGuide({ city }: { city: City }) {
  const pack = useCityPack(city);
  const places = pack?.places ?? GUIDES[city.id] ?? EMPTY_PLACES;
  const moods = pack?.moods ?? MOODS[city.id] ?? EMPTY_MOODS;
  const hostKey = HOST_PICKS_KEY[city.id];
  const entitlements = useEntitlements(city.id);
  const showAd = FEATURES.nativeAds && entitlements.showNativeAds;
  const sponsor = useCitySponsor(city.id, showAd);
  const { colors: c, nordic } = useTheme();
  // The guide is only written in French and English: the other languages read the English one.
  const fr = currentLanguage() === 'fr';
  const lang = fr ? 'fr' : 'en';
  const labels = fr
    ? [
        'Cafés',
        'Restaurants',
        'Culture',
        'Saunas',
        'Marchés & food courts',
        'Parcs et jardins',
        'Plages',
        'Shopping',
      ]
    : [
        'Cafés',
        'Restaurants',
        'Culture',
        'Saunas',
        'Markets & food courts',
        'Parks and gardens',
        'Beaches',
        'Shopping',
      ];
  const db = useSQLiteContext();
  const events = useCityEvents(city.id);
  const [saved, save] = useState<string[] | null>(null);
  const queue = useRef(Promise.resolve());
  const [mood, choose] = useState<Mood | null>(null);
  const [host, setHost] = useState<string[] | null>(null);
  const [edit, setEdit] = useState(false);
  const hostMode = mood?.key === 'host';
  const picks = hostMode ? (host ?? mood?.ids) : mood?.ids;
  const [kind, select] = useState(-1);
  const [query, search] = useState('');
  const [openPlaceId, setOpenPlaceId] = useState<string | null>(null);
  const [here, position] = useState<GeoPoint | null>(null);
  const [busy, setBusy] = useState(false);
  const error = () =>
    Alert.alert(fr ? 'Action indisponible. Réessaie.' : 'Unavailable. Try again.');
  useEffect(() => {
    getSetting(db, 'savedPlaces')
      .then(save)
      .catch(() => save([]));
    const defaults = moods.find((m) => m.key === 'host')?.ids ?? [];
    if (!hostKey || defaults.length === 0) return;
    getSetting(db, hostKey)
      .then((ids) => setHost(ids ?? defaults))
      .catch(() => setHost(defaults));
  }, [db, hostKey, moods]);

  function toggle(id: string) {
    if (!saved) return;
    const next = saved.includes(id) ? saved.filter((v) => v !== id) : [...saved, id];
    save(next);
    queue.current = queue.current
      .then(() => setSetting(db, 'savedPlaces', next))
      .catch(() => {
        Alert.alert(fr ? 'Favoris non enregistrés' : 'Could not save favourites');
      });
  }

  function toggleHost(id: string) {
    if (!host || !hostKey) return;
    const next = host.includes(id) ? host.filter((v) => v !== id) : [...host, id];
    setHost(next);
    queue.current = queue.current.then(() => setSetting(db, hostKey, next)).catch(error);
  }

  async function locate() {
    if (here) return position(null);
    setBusy(true);
    try {
      if (!(await Location.requestForegroundPermissionsAsync()).granted) {
        Alert.alert(
          fr ? 'Position refusée. La liste reste disponible.' : 'Location denied. Keep browsing.',
        );
        return;
      }
      position(
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })).coords,
      );
    } catch {
      error();
    } finally {
      setBusy(false);
    }
  }

  const items = places
    .filter((p) => !picks || picks.includes(p.id))
    .filter(
      (p) => kind === -1 || (kind === labels.length ? saved?.includes(p.id) : kind === p.kind),
    )
    .filter((p) =>
      clean([p.name, p.address, labels[p.kind], p[lang]].join(' ')).includes(clean(query.trim())),
    )
    .map((p) => ({ ...p, meters: here ? distanceMeters(here, p) : 0 }))
    .sort((a, b) =>
      here || !picks ? a.meters - b.meters : picks.indexOf(a.id) - picks.indexOf(b.id),
    );
  const link = { color: c.stamp, fontFamily: fonts.bodyBold, paddingVertical: spacing.md };
  return (
    <Screen edges={['top', 'right', 'left']}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: spacing.md, paddingBottom: 100 }}
      >
        <Text style={{ color: c.stamp, fontFamily: fonts.bodyBold }}>
          {city.name.toUpperCase()}
        </Text>
        <Text
          accessibilityRole="header"
          style={{ color: c.ink, fontFamily: fonts.title, fontSize: 34 }}
        >
          {fr ? 'Bonnes adresses' : 'Local picks'}
        </Text>
        <CitySwitch />
        <CountryCultureCard countryId={city.countryId} />
        {sponsor && <NativeSponsorCard sponsor={sponsor} visible={showAd} />}
        <CityEventsSection key={city.id} city={city.id} events={events} />
        {events && events.length > 0 && (
          <PersonalizedEventsSection
            events={events}
            timeZone={city.timeZone}
            favoritePlaceIds={saved ?? []}
          />
        )}
        <Text style={{ color: c.ink, fontFamily: fonts.bodyBold, fontSize: 18 }}>
          {fr ? 'De quoi avez-vous envie ?' : 'What are you in the mood for?'}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {moods.map((m) => {
            const active = m === mood;
            const dark = !active && m.key === 'host';
            return (
              <Pressable
                key={m.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  choose(active ? null : m);
                  setEdit(false);
                  select(-1);
                  search('');
                }}
                style={{
                  flexBasis: '46%',
                  flexGrow: 1,
                  minHeight: 55,
                  justifyContent: 'center',
                  padding: spacing.md,
                  borderRadius: nordic ? radius.md : radius.card,
                  backgroundColor: active ? c.lantern : dark ? c.tabBar : c.paperLight,
                }}
              >
                <Text
                  style={{
                    fontFamily: fonts.bodyBold,
                    color: active ? c.tabBar : dark ? c.lantern : c.ink,
                  }}
                >
                  {m[lang]}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {mood && (
          <Text style={{ color: c.ink, fontFamily: fonts.body }}>{fr ? mood.tip : mood.hint}</Text>
        )}
        {hostMode && (
          <Pressable accessibilityRole="button" onPress={() => setEdit(!edit)}>
            <Text style={link}>
              {edit
                ? fr
                  ? 'Terminer'
                  : 'Done'
                : fr
                  ? 'Modifier la sélection locale'
                  : 'Edit local picks'}
            </Text>
          </Pressable>
        )}
        {hostMode &&
          edit &&
          places.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="checkbox"
              disabled={!host}
              accessibilityState={{ checked: !!host?.includes(p.id) }}
              onPress={() => toggleHost(p.id)}
            >
              <Text style={link}>
                {host?.includes(p.id) ? '✓  ' : '＋  '}
                {p.name}
              </Text>
            </Pressable>
          ))}
        {mood || query || kind !== -1 || here ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              choose(null);
              setEdit(false);
              select(-1);
              search('');
              position(null);
            }}
          >
            <Text style={link}>{fr ? 'Réinitialiser les filtres' : 'Reset filters'}</Text>
          </Pressable>
        ) : null}
        <TextInput
          value={query}
          onChangeText={search}
          accessibilityLabel={fr ? 'Rechercher' : 'Search'}
          placeholder={fr ? 'Nom, quartier, envie…' : 'Name, neighbourhood, mood…'}
          placeholderTextColor={c.muted}
          style={{
            backgroundColor: c.paperLight,
            padding: spacing.lg,
            borderRadius: radius.md,
            color: c.ink,
          }}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {[fr ? 'Tout' : 'All', ...labels, fr ? 'Favoris' : 'Favourites'].map((label, i) => (
            <FilterChip
              key={label}
              label={label}
              selected={kind === i - 1}
              onPress={() => select(i - 1)}
            />
          ))}
        </View>
        {items.length === 0 && (
          <Text style={{ color: c.ink }}>
            {fr ? 'Aucune adresse dans cette sélection.' : 'No matches.'}
          </Text>
        )}
        {items.map((p) => (
          <View
            key={p.id}
            style={{
              gap: spacing.sm,
              backgroundColor: c.paperLight,
              padding: spacing.lg,
              borderRadius: nordic ? radius.md : radius.card,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text style={{ flex: 1, color: c.stamp, fontFamily: fonts.bodyBold }}>
                {labels[p.kind]}
                {mood?.key === 'hour'
                  ? SHORT_STOPS.includes(p.id)
                    ? ' · 20–30 min'
                    : ' · 30–45 min'
                  : ''}
                {here ? ' · ≈ ' + Math.round(p.meters / 10) * 10 + ' m' : ''}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={(fr ? 'Favori ' : 'Favourite ') + p.name}
                accessibilityState={{ selected: !!saved?.includes(p.id) }}
                disabled={!saved}
                onPress={() => toggle(p.id)}
              >
                <Text style={{ color: c.stamp, fontSize: 26, padding: spacing.sm }}>
                  {saved?.includes(p.id) ? '★' : '☆'}
                </Text>
              </Pressable>
            </View>
            <Text style={{ fontFamily: fonts.title, fontSize: 24, color: c.ink }}>{p.name}</Text>
            <Text style={{ color: c.muted }}>{p.address}</Text>
            <Text style={{ color: c.ink, fontFamily: fonts.body, lineHeight: 22 }}>{p[lang]}</Text>
            <PlaceEvents placeId={p.id} events={events} timeZone={city.timeZone} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xl }}>
              <Pressable accessibilityRole="button" onPress={() => setOpenPlaceId(p.id)}>
                <Text style={link}>{fr ? "Lire l'histoire →" : 'Read full story →'}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="link"
                onPress={() =>
                  router.push({
                    pathname: '/',
                    params: {
                      placeId: p.id,
                      lat: p.latitude?.toString(),
                      lng: p.longitude?.toString(),
                    },
                  })
                }
              >
                <Text style={link}>{fr ? 'Y aller ↗' : 'Go there ↗'}</Text>
              </Pressable>
              {p.url ? (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => Linking.openURL(p.url).catch(error)}
                >
                  <Text style={link}>{fr ? 'Site officiel ↗' : 'Official site ↗'}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))}
      </ScrollView>
      <PlacePageModal placeId={openPlaceId} events={events} onClose={() => setOpenPlaceId(null)} />
    </Screen>
  );
}
