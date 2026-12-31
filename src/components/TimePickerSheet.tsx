import { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useThemedStyles } from '../theme/useThemedStyles';
import type { ThemeColors } from '../theme/types';
import { radius, spacing } from '../theme';
import { hapticSelection } from '../utils/haptics';
import { pad2 } from '../utils/time';

const HOURS = Array.from({ length: 24 }, (_, index) => index);
const MINUTES = Array.from({ length: 60 }, (_, index) => index);

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;

interface WheelColumnProps {
  label: string;
  values: readonly number[];
  selected: number;
  onChange: (value: number) => void;
}

function WheelColumn({ label, values, selected, onChange }: WheelColumnProps) {
  const styles = useThemedStyles(createStyles);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const selectedIndex = Math.max(0, values.indexOf(selected));

  const handleChange = (value: number) => {
    hapticSelection();
    onChange(value);
    const index = Math.max(0, values.indexOf(value));
    scrollRef.current?.scrollTo({
      y: index * ITEM_HEIGHT,
      animated: true,
    });
  };

  return (
    <View style={styles.column}>
      <Text style={styles.columnLabel}>{label}</Text>
      <ScrollView
        ref={scrollRef}
        style={styles.wheel}
        contentContainerStyle={styles.wheelContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => {
          scrollRef.current?.scrollTo({
            y: selectedIndex * ITEM_HEIGHT,
            animated: false,
          });
        }}
      >
        {values.map((value) => {
          const active = value === selected;
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${label} ${pad2(value)}`}
              onPress={() => handleChange(value)}
              style={({ pressed }) => [
                styles.item,
                active && styles.itemActive,
                pressed && styles.itemPressed,
              ]}
            >
              <Text
                style={[styles.itemText, active && styles.itemTextActive]}
              >
                {pad2(value)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export interface TimePickerSheetProps {
  visible: boolean;
  title: string;
  hour: number;
  minute: number;
  onCancel: () => void;
  onConfirm: (value: { hour: number; minute: number }) => void;
}

/**
 * In-place time picker. Rendered as an absolute overlay so it can live inside
 * an already-open Modal (nested native modals are unreliable on Android).
 */
export function TimePickerSheet({
  visible,
  title,
  hour,
  minute,
  onCancel,
  onConfirm,
}: TimePickerSheetProps) {
  if (!visible) return null;
  return (
    <TimePickerSheetContent
      title={title}
      hour={hour}
      minute={minute}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

type TimePickerSheetContentProps = Omit<TimePickerSheetProps, 'visible'>;

function TimePickerSheetContent({
  title,
  hour,
  minute,
  onCancel,
  onConfirm,
}: TimePickerSheetContentProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [draftHour, setDraftHour] = useState(hour);
  const [draftMinute, setDraftMinute] = useState(minute);

  return (
    <View style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="关闭时间选择"
        onPress={onCancel}
        style={styles.backdrop}
      />
      <View
        style={[
          styles.sheet,
          { paddingBottom: Math.max(insets.bottom, spacing.xl) },
        ]}
      >
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.preview}>
          {pad2(draftHour)}:{pad2(draftMinute)}
        </Text>
        <View style={styles.columns}>
          <WheelColumn
            label="时"
            values={HOURS}
            selected={draftHour}
            onChange={setDraftHour}
          />
          <WheelColumn
            label="分"
            values={MINUTES}
            selected={draftMinute}
            onChange={setDraftMinute}
          />
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={onCancel}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          >
            <Text style={styles.cancelText}>取消</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => onConfirm({ hour: draftHour, minute: draftMinute })}
            style={({ pressed }) => [
              styles.action,
              styles.confirm,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.confirmText}>确定</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export interface TimePickerFieldProps {
  label: string;
  hour: number;
  minute: number;
  /** e.g. 次日 — shown when the value lands on a later calendar day. */
  badge?: string | null;
  onPress: () => void;
  disabled?: boolean;
}

export function TimePickerField({
  label,
  hour,
  minute,
  badge,
  onPress,
  disabled = false,
}: TimePickerFieldProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${pad2(hour)}:${pad2(minute)}`}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.field,
        pressed && styles.fieldPressed,
        disabled && styles.fieldDisabled,
      ]}
    >
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.fieldValueRow}>
        <Text style={styles.fieldValue}>
          {pad2(hour)}:{pad2(minute)}
        </Text>
        {badge ? <Text style={styles.fieldBadge}>{badge}</Text> : null}
      </View>
    </Pressable>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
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
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  preview: {
    marginTop: 6,
    fontSize: 28,
    fontWeight: '300',
    color: colors.text,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  columns: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.lg,
  },
  column: {
    flex: 1,
  },
  columnLabel: {
    marginBottom: spacing.sm,
    fontSize: 12,
    letterSpacing: 0.5,
    color: colors.muted,
    textAlign: 'center',
  },
  wheel: {
    height: ITEM_HEIGHT * VISIBLE_ITEMS,
    borderRadius: radius.md,
    backgroundColor: colors.page,
  },
  wheelContent: {
    paddingVertical: ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2),
  },
  item: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    marginHorizontal: spacing.sm,
  },
  itemActive: {
    backgroundColor: colors.surfaceOpaque,
  },
  itemPressed: {
    opacity: 0.7,
  },
  itemText: {
    fontSize: 18,
    color: colors.muted,
    fontVariant: ['tabular-nums'],
  },
  itemTextActive: {
    color: colors.text,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  action: {
    flex: 1,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirm: {
    backgroundColor: colors.accent,
  },
  cancelText: {
    fontSize: 15,
    color: colors.muted,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.onAccent,
  },
  pressed: {
    opacity: 0.85,
  },
  field: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.page,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  fieldPressed: {
    opacity: 0.7,
  },
  fieldDisabled: {
    opacity: 0.4,
  },
  fieldLabel: {
    fontSize: 11,
    letterSpacing: 0.4,
    color: colors.muted,
  },
  fieldValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 2,
  },
  fieldValue: {
    fontSize: 22,
    color: colors.text,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
  fieldBadge: {
    fontSize: 11,
    color: colors.textSecondary,
  },
});
