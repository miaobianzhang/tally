import type { CategoryId, Session } from '../types';

export interface ActivityHistoryOptions {
  /** 最多返回多少条（默认 60）。 */
  limit?: number;
  /** 只看该分类的历史；不传则跨分类。 */
  category?: CategoryId;
}

/**
 * 从历史记录里收集活动名称：按开始时间倒序、忽略大小写去重。
 * 用于「活动内容」输入框的历史建议，通常按当前选中的分类过滤。
 */
export function collectRecentActivities(
  sessions: Session[],
  { limit = 60, category }: ActivityHistoryOptions = {},
): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  const recentFirst = [...sessions].sort((a, b) => b.startedAt - a.startedAt);
  for (const session of recentFirst) {
    if (category && session.category !== category) continue;
    const name = session.activity.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
    if (names.length >= limit) break;
  }
  return names;
}
