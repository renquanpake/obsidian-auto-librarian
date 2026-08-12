/**
 * Auto Librarian — 流水账 (Daily Log) Detection and Cleaning
 * Detects low-value journal/log entries and cleans or flags them.
 */

import { LOG_PATTERNS } from './utils';

export interface CleanResult {
  lines_removed: number;
  lines_kept: number;
  reason: string;
}

/** Check if a single line matches 流水账 patterns */
function isLogLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;

  // Skip structural elements
  if (/^#{1,6}\s/.test(trimmed)) return false;
  if (/^```/.test(trimmed)) return false;
  if (/^\|[^|]/.test(trimmed)) return false;
  if (/^-\s\[[ x]\]/.test(trimmed)) return false;

  for (const pattern of LOG_PATTERNS) {
    if (pattern.test(trimmed)) return true;
  }
  return false;
}

/** Analyze content — returns the ratio of 流水账 lines */
export function analyzeLogRatio(content: string): { ratio: number; logLines: string[] } {
  const lines = content.split('\n');
  const logLines = lines.filter(isLogLine);
  return {
    ratio: logLines.length / Math.max(lines.length, 1),
    logLines,
  };
}

/** Remove 流水账 lines from content */
export function cleanLogContent(
  content: string,
  threshold = 0.3,
): { cleaned: string; result: CleanResult } {
  const lines = content.split('\n');
  const kept: string[] = [];
  let removed = 0;

  for (const line of lines) {
    if (isLogLine(line)) {
      removed++;
    } else {
      kept.push(line);
    }
  }

  const ratio = removed / Math.max(lines.length, 1);
  const reason = ratio > threshold
    ? `检测到 ${removed}/${lines.length} 行流水账（占比 ${(ratio * 100).toFixed(0)}%），已清理`
    : `清理了 ${removed} 行流水账`;

  return {
    cleaned: kept.join('\n'),
    result: { lines_removed: removed, lines_kept: kept.length, reason },
  };
}

/** Check if an entire note is pure 流水账 (>70% lines match) */
export function isPureLog(content: string): boolean {
  if (content.length < 50) return false;
  const { ratio } = analyzeLogRatio(content);
  return ratio > 0.7;
}