/**
 * Auto Librarian — Note Organizer Pipeline
 * Processes a single note: classify → clean → link → categorize.
 */

import { AIService } from './ai-service';
import { classifyNoteContent, quickClassify, ClassificationResult } from './classifier';
import { cleanLogContent, isPureLog, CleanResult } from './cleaner';
import { Librarian } from './embedder';

export interface OrganizeResult {
  file: string;
  action: 'moved' | 'cleaned' | 'linked' | 'archived' | 'skipped';
  from_category?: string;
  to_category?: string;
  clean_result?: CleanResult;
  links_added?: number;
  detail: string;
}

/** Detect which category directory a file currently lives in */
function detectCurrentCategory(filePath: string): string {
  const categories = ['工具配置', '工作', '学习', '人物', '对话记忆', '我的设想', '存档'];
  for (const cat of categories) {
    if (filePath.includes(`/${cat}/`) || filePath.includes(`\\${cat}\\`)) {
      return cat;
    }
  }
  return '根目录';
}

/** Run the full organize pipeline on a single note */
export async function organizeNote(
  ai: AIService,
  librarian: Librarian,
  filePath: string,
  title: string,
  content: string,
  allNotes: { path: string; title: string; content: string }[],
): Promise<OrganizeResult> {
  // Step 1: Classify
  let classification: ClassificationResult;
  try {
    classification = await classifyNoteContent(ai, title, content);
  } catch {
    const cat = quickClassify(content);
    classification = { category: cat, is_log: false, tags: [], summary: '', suggested_links: [] };
  }

  // Step 2: Check if pure log (should be archived)
  if (isPureLog(content) || classification.is_log) {
    return { file: filePath, action: 'archived', detail: `纯流水账，建议归档（分类：${classification.category}）` };
  }

  // Step 3: Clean log lines
  const { cleaned, result: cleanResult } = cleanLogContent(content);
  if (cleanResult.lines_removed > 0) {
    return { file: filePath, action: 'cleaned', clean_result: cleanResult, detail: cleanResult.reason };
  }

  // Step 4: Suggest wiki links
  try {
    const links = await librarian.suggestLinks(title, cleaned, allNotes, 3);
    if (links.length > 0) {
      return { file: filePath, action: 'linked', links_added: links.length, detail: `推荐关联：${links.map(l => l.title).join('、')}` };
    }
  } catch { /* skip on failure */ }

  // Step 5: Check if file should be moved to a category folder
  const currentCategory = detectCurrentCategory(filePath);
  if (currentCategory !== classification.category && classification.category !== '其他') {
    return { file: filePath, action: 'moved', from_category: currentCategory, to_category: classification.category, detail: `建议从 ${currentCategory} 移至 ${classification.category}` };
  }

  return { file: filePath, action: 'skipped', detail: '无需处理' };
}