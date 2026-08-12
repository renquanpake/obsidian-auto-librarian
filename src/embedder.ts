/**
 * Auto Librarian — Semantic Librarian
 * Builds an embedding index and finds related notes via cosine similarity.
 */

import { AIService } from './ai-service';

export class Librarian {
  private ai: AIService;
  private index: { path: string; title: string; embedding: number[] }[] = [];

  constructor(ai: AIService) {
    this.ai = ai;
  }

  /** Build embedding index for all notes */
  async buildIndex(
    notes: { path: string; title: string; content: string }[],
  ): Promise<void> {
    this.index = [];
    for (const note of notes) {
      try {
        const embedding = await this.ai.embed(note.title + '\n' + note.content.slice(0, 2000));
        this.index.push({ path: note.path, title: note.title, embedding });
      } catch (e) {
        console.error(`Embedding failed for ${note.path}:`, e);
      }
    }
  }

  /** Find top-K similar notes by cosine similarity against a query embedding */
  findSimilar(
    queryEmb: number[],
    topK = 5,
  ): { path: string; title: string; score: number }[] {
    return this.index
      .map(entry => ({
        path: entry.path,
        title: entry.title,
        score: AIService.cosineSimilarity(queryEmb, entry.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  /** Suggest wiki links for a note by computing on-the-fly embedding comparisons */
  async suggestLinks(
    title: string,
    content: string,
    allNotes: { path: string; title: string; content: string }[],
    topK = 5,
  ): Promise<{ path: string; title: string; reason: string }[]> {
    try {
      const sourceEmb = await this.ai.embed(title + '\n' + content.slice(0, 2000));
      const scored: { path: string; title: string; score: number }[] = [];

      for (const note of allNotes) {
        if (note.title === title) continue;
        try {
          const noteEmb = await this.ai.embed(note.title + '\n' + note.content.slice(0, 500));
          scored.push({
            path: note.path,
            title: note.title,
            score: AIService.cosineSimilarity(sourceEmb, noteEmb),
          });
        } catch { /* skip notes that fail embedding */ }
      }

      return scored
        .sort((a, b) => b.score - a.score)
        .slice(0, topK)
        .map(s => ({
          path: s.path,
          title: s.title,
          reason: `语义相似度 ${(s.score * 100).toFixed(0)}%`,
        }));
    } catch {
      return [];
    }
  }
}