import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  addPlannerItem,
  createPlannerList,
  ensureDefaultPlannerList,
  listPlannerLists,
  type PlannerItemType,
  type PlannerList,
} from '@/db/planner';
import { useCity } from '@/features/city/useCity';
import { FEATURES } from '@/features/flags/features';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';

interface AddToPlannerButtonProps {
  itemType: PlannerItemType;
  targetId: string;
  title: string;
  compact?: boolean;
}

// One-tap button to pin a POI, walk, event, or feast into the local SQLite Travel Agenda.
// Long-press or the picker lets the user choose a list, day (1..5), or create a new list.
export function AddToPlannerButton({
  itemType,
  targetId,
  title,
  compact = false,
}: AddToPlannerButtonProps) {
  const db = useSQLiteContext();
  const city = useCity();
  const { colors, nordic } = useTheme();
  const styles = useMemo(() => createStyles(colors, nordic), [colors, nordic]);

  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false);
  const [lists, setLists] = useState<PlannerList[]>([]);
  const [dayIndex, setDayIndex] = useState<number | null>(null);
  const [newTitle, setNewTitle] = useState('');

  if (!FEATURES.travelPlanner) return null;

  const quickAdd = async (listId?: string, chosenDay: number | null = dayIndex) => {
    const targetListId =
      listId ?? (await ensureDefaultPlannerList(db, city.id, t('planner.defaultList'))).id;
    await addPlannerItem(db, {
      listId: targetListId,
      dayIndex: chosenDay,
      itemType,
      targetId,
      title,
    });
    setSaved(true);
    setOpen(false);
  };

  const openPicker = async () => {
    const existing = await listPlannerLists(db, city.id);
    if (existing.length === 0) {
      const def = await ensureDefaultPlannerList(db, city.id, t('planner.defaultList'));
      setLists([def]);
    } else {
      setLists(existing);
    }
    setOpen(true);
  };

  const createAndAdd = async () => {
    if (!newTitle.trim()) return;
    const created = await createPlannerList(db, { cityId: city.id, title: newTitle });
    setNewTitle('');
    await quickAdd(created.id, dayIndex);
  };

  return (
    <>
      <Button
        variant="secondary"
        label={t(saved ? 'planner.added' : compact ? 'planner.addShort' : 'planner.addButton')}
        onPress={() => {
          openPicker().catch(console.warn);
        }}
      />
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        >
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{t('planner.pickTitle')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daysRow}>
              {[null, 1, 2, 3, 4, 5].map((day) => {
                const active = dayIndex === day;
                return (
                  <Pressable
                    key={String(day)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setDayIndex(day)}
                    style={[
                      styles.dayChip,
                      {
                        backgroundColor: active ? colors.ink : colors.paperLight,
                        borderColor: colors.ink,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? colors.paper : colors.ink,
                        fontFamily: fonts.bodyBold,
                      }}
                    >
                      {day === null ? t('planner.unscheduled') : t('planner.dayN', { n: day })}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {lists.map((list) => (
              <Pressable
                key={list.id}
                accessibilityRole="button"
                onPress={() => {
                  quickAdd(list.id, dayIndex).catch(console.warn);
                }}
                style={styles.listRow}
              >
                <Text style={styles.listTitle}>{list.title}</Text>
                <Text style={styles.listAdd}>+</Text>
              </Pressable>
            ))}
            <View style={styles.newRow}>
              <TextInput
                value={newTitle}
                onChangeText={setNewTitle}
                placeholder={t('planner.newListPlaceholder')}
                placeholderTextColor={colors.muted}
                style={styles.input}
              />
              <Button
                label="+"
                onPress={() => {
                  createAndAdd().catch(console.warn);
                }}
              />
            </View>
            <Button variant="secondary" label={t('events.close')} onPress={() => setOpen(false)} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const createStyles = (c: ThemeColors, nordic: boolean) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(0,0,0,0.4)',
    },
    sheet: {
      backgroundColor: c.paperWhite,
      borderTopLeftRadius: nordic ? radius.lg : radius.card,
      borderTopRightRadius: nordic ? radius.lg : radius.card,
      padding: spacing.lg,
      gap: spacing.sm,
      borderTopWidth: 2,
      borderColor: c.ink,
    },
    sheetTitle: { fontFamily: fonts.title, fontSize: 22, color: c.ink },
    daysRow: { flexGrow: 0, marginVertical: spacing.xs },
    dayChip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      marginRight: spacing.xs,
    },
    listRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: spacing.md,
      backgroundColor: c.paperLight,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: c.kraft,
    },
    listTitle: { fontFamily: fonts.bodyBold, fontSize: 15, color: c.ink },
    listAdd: { fontFamily: fonts.bodyBold, fontSize: 20, color: c.stamp },
    newRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
    input: {
      flex: 1,
      borderWidth: 1.5,
      borderColor: c.kraft,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      color: c.ink,
      fontFamily: fonts.body,
    },
  });
