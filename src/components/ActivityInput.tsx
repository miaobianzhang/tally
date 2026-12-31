import { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { ThemeColors } from '../theme/types';
import { radius, spacing } from '../theme';

const DEFAULT_MAX_SUGGESTIONS = 12;

interface ActivityInputProps {
  value: string;
  onChangeText: (text: string) => void;
  /** 历史活动名称，按最近使用排序、已去重。 */
  suggestions: string[];
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
  maxLength?: number;
  maxSuggestions?: number;
}

/**
 * 活动内容输入框：边输入边在历史活动里搜索。
 * 输入为空时展示最近用过的活动，点击任意一条即可填入。
 * 历史项多为几个字，用胶囊流式布局，一屏能放很多条。
 */
export function ActivityInput({
  value,
  onChangeText,
  suggestions,
  onSubmitEditing,
  autoFocus = false,
  maxLength = 120,
  maxSuggestions = DEFAULT_MAX_SUGGESTIONS,
}: ActivityInputProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const query = value.trim().toLowerCase();

  const matches = useMemo(() => {
    const matched = query
      ? suggestions.filter((item) => item.toLowerCase().includes(query))
      : suggestions;
    const ordered = query
      ? [...matched].sort((a, b) => {
          const aPrefix = a.toLowerCase().startsWith(query) ? 0 : 1;
          const bPrefix = b.toLowerCase().startsWith(query) ? 0 : 1;
          return aPrefix - bPrefix;
        })
      : matched;
    return ordered.slice(0, maxSuggestions);
  }, [query, suggestions, maxSuggestions]);

  // 已经精确输入某个历史活动时收起列表，选完即收起。
  const onlyExactMatch =
    query.length > 0 &&
    matches.length === 1 &&
    matches[0].toLowerCase() === query;
  const showList = matches.length > 0 && !onlyExactMatch;

  return (
    <View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="刚才做了什么？"
        placeholderTextColor={colors.muted}
        autoFocus={autoFocus}
        maxLength={maxLength}
        returnKeyType="done"
        onSubmitEditing={onSubmitEditing}
        accessibilityLabel="活动内容"
        style={styles.input}
      />

      {showList ? (
        <View style={styles.suggestions}>
          <Text style={styles.caption}>
            {query.length > 0
              ? `匹配 ${matches.length} 条`
              : '最近记录'}
          </Text>
          <View style={styles.chips}>
            {matches.map((item, index) => (
              <Pressable
                key={`${item}-${index}`}
                accessibilityRole="button"
                accessibilityLabel={`历史活动 ${item}`}
                onPress={() => onChangeText(item)}
                style={({ pressed }) => [
                  styles.chip,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.chipText} numberOfLines={1}>
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  input: {
    height: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.page,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.text,
  },
  suggestions: {
    marginTop: spacing.sm,
  },
  caption: {
    fontSize: 11,
    color: colors.muted,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 6,
  },
  chip: {
    maxWidth: '100%',
    height: 34,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.page,
  },
  chipText: {
    fontSize: 14,
    color: colors.text,
  },
  pressed: {
    opacity: 0.6,
  },
});
