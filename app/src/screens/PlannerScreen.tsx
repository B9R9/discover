import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button } from '@/components/Button';
import { RoundButton } from '@/components/RoundButton';
import { Screen } from '@/components/Screen';
import {
  createPlannerList,
  ensureDefaultPlannerList,
  listPlannerItems,
  listPlannerLists,
  movePlannerItemToDay,
  removePlannerItem,
  syncPlannerDoneWithDiscoveries,
  togglePlannerItemDone,
  type PlannerItem,
  type PlannerList,
} from '@/db/planner';
import { useCity } from '@/features/city/useCity';
import { usePlannerAccess } from '@/features/planner/plannerAccess';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type PlannerMode = 'lists' | 'agenda';

// Local Travel Agenda / Wishlists screen (100% SQLite, offline-first).
export function PlannerScreen({ hasFullAccess = true }: { hasFullAccess?: boolean }) {
  const db = useSQLiteContext();
  const city = useCity();
  const access = usePlannerAccess(hasFullAccess);
  const { colors, nordic } = useTheme();
  const styles = useMemo(() => createStyles(colors, nordic), [colors, nordic]);

  const [mode, setMode] = useState<PlannerMode>('lists');
  const [lists, setLists] = useState<PlannerList[]>([]);
  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [items, setItems] = useState<PlannerItem[]>([]);
  const [newListName, setNewListName] = useState('');
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [gateNotice, setGateNotice] = useState(false);

  const applySnapshot = useCallback(
    async (preferredListId: string | null) => {
      await syncPlannerDoneWithDiscoveries(db);
      let currentLists = await listPlannerLists(db, city.id);
      if (currentLists.length === 0) {
        currentLists = [await ensureDefaultPlannerList(db, city.id, t('planner.defaultList'))];
      }
      const chosenId =
        preferredListId && currentLists.some((l) => l.id === preferredListId)
          ? preferredListId
          : currentLists[0]!.id;
      const loadedItems = await listPlannerItems(db, chosenId);
      return { currentLists, chosenId, loadedItems };
    },
    [db, city.id],
  );

  const load = useCallback(async () => {
    const { currentLists, chosenId, loadedItems } = await applySnapshot(activeListId);
    setLists(currentLists);
    setActiveListId(chosenId);
    setItems(loadedItems);
  }, [applySnapshot, activeListId]);

  useEffect(() => {
    let cancelled = false;
    applySnapshot(activeListId)
      .then(({ currentLists, chosenId, loadedItems }) => {
        if (cancelled) return;
        setLists(currentLists);
        setActiveListId(chosenId);
        setItems(loadedItems);
      })
      .catch(console.warn);
    return () => {
      cancelled = true;
    };
  }, [applySnapshot, activeListId]);

  const visibleItems =
    mode === 'agenda' ? items.filter((item) => item.dayIndex === selectedDay) : items;

  const handleCreateList = async () => {
    if (!newListName.trim()) return;
    if (!access.canCreateList(lists.length)) {
      setGateNotice(true);
      return;
    }
    setGateNotice(false);
    const created = await createPlannerList(db, { cityId: city.id, title: newListName });
    setNewListName('');
    setActiveListId(created.id);
    await load();
  };

  const renderItem = ({ item, index }: { item: PlannerItem; index: number }) => {
    const done = item.doneAt !== null;
    return (
      <View style={styles.itemCard}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          onPress={() => {
            togglePlannerItemDone(db, item.id, !done).then(load).catch(console.warn);
          }}
          style={[styles.check, done && { backgroundColor: colors.ink }]}
        >
          {done && <Text style={{ color: colors.paper, fontFamily: fonts.bodyBold }}>✓</Text>}
        </Pressable>
        <View style={styles.itemBody}>
          <Text style={[styles.itemTitle, done && styles.doneText]}>
            {mode === 'agenda' ? `${index + 1}. ${item.title}` : item.title}
          </Text>
          <Text style={styles.itemMeta}>
            {item.dayIndex ? t('planner.dayN', { n: item.dayIndex }) : t('planner.unscheduled')}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('planner.nextDay')}
          onPress={() => {
            const nextDay =
              item.dayIndex === null ? 1 : item.dayIndex >= 5 ? null : item.dayIndex + 1;
            movePlannerItemToDay(db, item.id, nextDay).then(load).catch(console.warn);
          }}
          style={styles.pillBtn}
        >
          <Text style={styles.pillLabel}>{item.dayIndex ? `J${item.dayIndex}` : '+J'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('planner.remove')}
          onPress={() => {
            removePlannerItem(db, item.id).then(load).catch(console.warn);
          }}
          style={styles.deleteBtn}
        >
          <Text style={{ color: colors.muted, fontSize: 16 }}>✕</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
      >
        <View style={styles.header}>
          <RoundButton glyph="‹" label={t('subpage.back')} onPress={() => router.back()} />
          <Text accessibilityRole="header" style={styles.title}>
            {t('planner.title')}
          </Text>
        </View>

        <View style={styles.modeRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: mode === 'lists' }}
            onPress={() => setMode('lists')}
            style={[styles.modeChip, mode === 'lists' && { backgroundColor: colors.ink }]}
          >
            <Text style={[styles.modeText, mode === 'lists' && { color: colors.paper }]}>
              {t('planner.tabLists')}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: mode === 'agenda' }}
            onPress={() => setMode('agenda')}
            style={[styles.modeChip, mode === 'agenda' && { backgroundColor: colors.ink }]}
          >
            <Text style={[styles.modeText, mode === 'agenda' && { color: colors.paper }]}>
              {t('planner.tabAgenda')}
            </Text>
          </Pressable>
        </View>

        {mode === 'agenda' ? (
          <View style={styles.daysBar}>
            {[1, 2, 3, 4, 5].map((day) => {
              const active = selectedDay === day;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelectedDay(day)}
                  style={[styles.dayPill, active && { backgroundColor: colors.stamp }]}
                >
                  <Text style={[styles.dayPillText, active && { color: colors.paperLight }]}>
                    {t('planner.dayN', { n: day })}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.createRow}>
            <TextInput
              value={newListName}
              onChangeText={setNewListName}
              placeholder={t('planner.newListPlaceholder')}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <Button
              label="+"
              onPress={() => {
                handleCreateList().catch(console.warn);
              }}
            />
          </View>
        )}

        {gateNotice && (
          <Text style={styles.gateBanner} accessibilityLiveRegion="polite">
            {t('planner.limitReached', { max: access.maxLists })}
          </Text>
        )}

        <FlatList
          data={visibleItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={<Text style={styles.empty}>{t('planner.empty')}</Text>}
        />

        {mode === 'agenda' && visibleItems.length > 0 && (
          <Button
            label={t('planner.showOnMap')}
            onPress={() => {
              router.push('/');
            }}
          />
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const createStyles = (c: ThemeColors, nordic: boolean) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      marginBottom: spacing.md,
    },
    title: { fontFamily: fonts.title, fontSize: 28, color: c.ink },
    modeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
    modeChip: {
      flex: 1,
      minHeight: 42,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: c.ink,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.paperLight,
    },
    modeText: { fontFamily: fonts.bodyBold, fontSize: 14, color: c.ink },
    daysBar: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.md },
    dayPill: {
      flex: 1,
      paddingVertical: spacing.xs,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: c.kraft,
      alignItems: 'center',
      backgroundColor: c.paperLight,
    },
    dayPillText: { fontFamily: fonts.bodyBold, fontSize: 12, color: c.ink },
    createRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
    input: {
      flex: 1,
      borderWidth: 1.5,
      borderColor: c.kraft,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      color: c.ink,
      fontFamily: fonts.body,
    },
    gateBanner: {
      fontFamily: fonts.bodyBold,
      fontSize: 13,
      color: c.stamp,
      marginBottom: spacing.sm,
    },
    listContent: { gap: spacing.sm, paddingBottom: spacing.xxxl },
    itemCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      padding: spacing.md,
      backgroundColor: c.paperLight,
      borderRadius: nordic ? radius.md : radius.card,
      borderWidth: 1,
      borderColor: c.kraft,
    },
    check: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 1.5,
      borderColor: c.ink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    itemBody: { flex: 1, gap: 2 },
    itemTitle: { fontFamily: fonts.bodyBold, fontSize: 15, color: c.ink },
    doneText: { textDecorationLine: 'line-through', color: c.muted },
    itemMeta: { fontFamily: fonts.body, fontSize: 12, color: c.muted },
    pillBtn: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 4,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: c.ink,
    },
    pillLabel: { fontFamily: fonts.bodyBold, fontSize: 12, color: c.ink },
    deleteBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    empty: { fontFamily: fonts.body, fontSize: 14, color: c.muted, paddingVertical: spacing.lg },
  });
