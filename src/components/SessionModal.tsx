import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { confirmAction } from '../utils/confirm';

import { useReduceMotion } from '../hooks/useReduceMotion';
import { useTally } from '../hooks/useTally';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { ThemeColors } from '../theme/types';
import { radius, spacing } from '../theme';
import type { CategoryId, TimerState } from '../types';
import { collectRecentActivities } from '../utils/activityHistory';
import { dayStart, formatClockTime, formatDuration } from '../utils/time';
import { ActivityInput } from './ActivityInput';
import { CategoryPicker } from './CategoryPicker';
import { TimePickerField, TimePickerSheet } from './TimePickerSheet';

type PendingTimer = Extract<TimerState, { status: 'pending' }>;

const STOP_EFFECT_DELAY_MS = 260;

export function SessionModal() {
  const { timer, lastCategory } = useTally();
  const reduceMotion = useReduceMotion();
  const pendingId = timer.status === 'pending' ? timer.id : null;
  const [visibleId, setVisibleId] = useState<string | null>(null);

  useEffect(() => {
    if (pendingId === null) return;

    const timeout = setTimeout(
      () => {
        setVisibleId(pendingId);
      },
      reduceMotion ? 0 : STOP_EFFECT_DELAY_MS,
    );

    return () => {
      clearTimeout(timeout);
    };
  }, [pendingId, reduceMotion]);

  if (timer.status !== 'pending' || visibleId !== timer.id) return null;

  return (
    <SessionSheet
      key={timer.id}
      pending={timer}
      initialActivity={timer.prefill?.activity ?? ''}
      initialCategory={timer.prefill?.category ?? lastCategory}
    />
  );
}

interface SessionSheetProps {
  pending: PendingTimer;
  initialActivity: string;
  initialCategory: CategoryId;
}

function SessionSheet({
  pending,
  initialActivity,
  initialCategory,
}: SessionSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { busy, savePending, discardPending, sessions } = useTally();
  const insets = useSafeAreaInsets();
  const [activity, setActivity] = useState(initialActivity);
  const [category, setCategory] = useState<CategoryId>(initialCategory);
  // 只允许把结束时间改到当前时刻之前，避免记录未来时段。
  const [openedAt] = useState(() => Date.now());
  const [startClock, setStartClock] = useState(() => clockOf(pending.startedAt));
  const [endClock, setEndClock] = useState(() => clockOf(pending.endedAt));
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);

  // 历史活动名称：只看当前分类，按最近使用排序、忽略大小写去重。
  const historyActivities = useMemo(
    () => collectRecentActivities(sessions, { category }),
    [sessions, category],
  );

  const startAt = isSameClock(startClock, pending.startedAt)
    ? pending.startedAt
    : withClockTime(pending.startedAt, startClock.hour, startClock.minute);
  const endAt = resolveEndAt(startAt, pending.endedAt, endClock);
  const durationMs = endAt - startAt;
  const endDayDiff = calendarDayDiff(startAt, endAt);
  const timeIssue =
    durationMs <= 0
      ? '结束时间需晚于开始时间'
      : endAt > openedAt + 60_000
        ? '结束时间不能晚于当前时间'
        : null;
  const canSave = activity.trim().length > 0 && !busy && timeIssue === null;

  const confirmDiscard = () => {
    if (busy) return;
    void confirmAction({
      title: '丢弃这段记录？',
      message: '计时数据将不会保存。',
      confirmLabel: '丢弃',
      destructive: true,
    }).then((ok) => {
      if (ok) void discardPending();
    });
  };

  const handleSave = async () => {
    if (!canSave) return;
    const saved = await savePending(activity, category, {
      startedAt: startAt,
      endedAt: endAt,
    });
    if (!saved) {
      Alert.alert('保存失败', '请重试。');
    }
  };

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={confirmDiscard}
    >
      <View style={styles.root}>
        <View style={styles.backdrop} />
        <KeyboardAvoidingView
          style={styles.flex}
          behavior="padding"
          keyboardVerticalOffset={0}
        >
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, spacing.xl) },
            ]}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={
                Platform.OS === 'ios' ? 'interactive' : 'on-drag'
              }
              contentContainerStyle={styles.scrollContent}
              bounces={false}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.title}>记录这段时间</Text>
              <Text style={styles.subtitle}>
                {formatDuration(Math.max(0, durationMs))} ·{' '}
                {formatClockTime(startAt)}
                {' – '}
                {endDayDiff > 0 ? `${dayLabel(endDayDiff)} ` : ''}
                {formatClockTime(endAt)}
              </Text>

              {pending.prefill ? (
                <Text style={styles.planHint}>
                  来自计划 · 活动名称和分类已预填，仍可修改
                </Text>
              ) : null}

              <View style={styles.timeRow}>
                <TimePickerField
                  label="开始时间"
                  hour={startClock.hour}
                  minute={startClock.minute}
                  onPress={() => {
                    Keyboard.dismiss();
                    setPicker('start');
                  }}
                />
                <TimePickerField
                  label="结束时间"
                  hour={endClock.hour}
                  minute={endClock.minute}
                  badge={endDayDiff > 0 ? dayLabel(endDayDiff) : null}
                  onPress={() => {
                    Keyboard.dismiss();
                    setPicker('end');
                  }}
                />
              </View>
              {timeIssue ? (
                <Text style={styles.timeHint}>{timeIssue}</Text>
              ) : endDayDiff > 0 ? (
                <Text style={styles.timeInfo}>
                  结束时间早于开始时间，已按{dayLabel(endDayDiff)}计算
                </Text>
              ) : null}

              <Text style={styles.label}>分类</Text>
              <CategoryPicker value={category} onChange={setCategory} />

              <Text style={styles.label}>活动内容</Text>
              <ActivityInput
                value={activity}
                onChangeText={setActivity}
                suggestions={historyActivities}
                autoFocus
                onSubmitEditing={Keyboard.dismiss}
              />

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="丢弃这段记录"
                  onPress={confirmDiscard}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.discard,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.discardText}>丢弃</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="保存记录"
                  onPress={() => {
                    void handleSave();
                  }}
                  disabled={!canSave}
                  style={({ pressed }) => [
                    styles.save,
                    !canSave && styles.saveDisabled,
                    pressed && canSave && styles.pressed,
                  ]}
                >
                  <Text style={styles.saveText}>保存</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>

        <TimePickerSheet
          visible={picker === 'start'}
          title="开始时间"
          hour={startClock.hour}
          minute={startClock.minute}
          onCancel={() => setPicker(null)}
          onConfirm={({ hour, minute }) => {
            setStartClock({ hour, minute });
            setPicker(null);
          }}
        />
        <TimePickerSheet
          visible={picker === 'end'}
          title="结束时间"
          hour={endClock.hour}
          minute={endClock.minute}
          onCancel={() => setPicker(null)}
          onConfirm={({ hour, minute }) => {
            setEndClock({ hour, minute });
            setPicker(null);
          }}
        />
      </View>
    </Modal>
  );
}

function clockOf(timestamp: number): { hour: number; minute: number } {
  const date = new Date(timestamp);
  return { hour: date.getHours(), minute: date.getMinutes() };
}

function isSameClock(
  clock: { hour: number; minute: number },
  timestamp: number,
): boolean {
  const current = clockOf(timestamp);
  return clock.hour === current.hour && clock.minute === current.minute;
}

function withClockTime(base: number, hour: number, minute: number): number {
  const date = new Date(base);
  date.setHours(hour, minute, 0, 0);
  return date.getTime();
}

function shiftDays(timestamp: number, days: number): number {
  const date = new Date(timestamp);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

function calendarDayDiff(from: number, to: number): number {
  return Math.round((dayStart(to) - dayStart(from)) / 86_400_000);
}

function dayLabel(days: number): string {
  return days === 1 ? '次日' : `第${days}天`;
}

/**
 * 结束时间只选时分，日期跟随原来的结束时间：未改动时保留原值（不丢秒）；
 * 改动后若早于开始时刻，则按次日计算（跨午夜记录）。
 */
function resolveEndAt(
  startAt: number,
  originalEnd: number,
  endClock: { hour: number; minute: number },
): number {
  if (isSameClock(endClock, originalEnd)) return originalEnd;
  const candidate = withClockTime(originalEnd, endClock.hour, endClock.minute);
  if (candidate > startAt) return candidate;
  return withClockTime(shiftDays(originalEnd, 1), endClock.hour, endClock.minute);
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrollContent: {
    paddingBottom: spacing.sm,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.overlay,
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.text,
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    color: colors.muted,
    fontVariant: ['tabular-nums'],
  },
  planHint: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.page,
    fontSize: 11,
    color: colors.textSecondary,
  },
  label: {
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    fontSize: 12,
    letterSpacing: 0.5,
    color: colors.muted,
  },
  timeRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  timeHint: {
    marginTop: spacing.sm,
    fontSize: 12,
    color: colors.danger,
  },
  timeInfo: {
    marginTop: spacing.sm,
    fontSize: 12,
    color: colors.muted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xxl,
  },
  discard: {
    height: 52,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discardText: {
    fontSize: 15,
    color: colors.danger,
  },
  save: {
    flex: 1,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveDisabled: {
    opacity: 0.35,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.onAccent,
    letterSpacing: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
});
