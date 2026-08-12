/**
 * Auto Librarian — Note Classifier
 * AI-based classification with keyword fallback when API is unavailable.
 */

import { AIService } from './ai-service';
import { CLASSIFY_SYSTEM_PROMPT, VAULT_CATEGORIES } from './utils';

export interface ClassificationResult {
  category: string;
  is_log: boolean;
  tags: string[];
  summary: string;
  suggested_links: string[];
}

/** Classify note content using AI chat completion */
export async function classifyNoteContent(
  ai: AIService,
  title: string,
  content: string,
): Promise<ClassificationResult> {
  const userPrompt = [
    `## 笔记标题\n${title}\n`,
    `## 笔记内容\n${content.slice(0, 4000)}\n`,
    `## 可选分类\n${VAULT_CATEGORIES.map(c => `- ${c.name}`).join('\n')}`,
    `\n请分析并返回 JSON。`,
  ].join('\n');

  try {
    const raw = await ai.chat([
      { role: 'system', content: CLASSIFY_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ]);

    // Parse JSON from response (strip markdown code fences if present)
    const jsonStr = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const result: ClassificationResult = JSON.parse(jsonStr);

    // Validate category against known list
    const validCategories = VAULT_CATEGORIES.map(c => c.name);
    if (!validCategories.includes(result.category)) {
      result.category = '其他';
    }

    return result;
  } catch (e) {
    console.error('Classification failed:', e);
    return {
      category: '其他',
      is_log: false,
      tags: [],
      summary: '分类失败',
      suggested_links: [],
    };
  }
}

/** Quick keyword-based classification — no API call needed */
export function quickClassify(content: string): string {
  const lower = content.toLowerCase();
  for (const cat of VAULT_CATEGORIES) {
    for (const kw of cat.keywords) {
      if (lower.includes(kw)) return cat.name;
    }
  }
  return '其他';
}