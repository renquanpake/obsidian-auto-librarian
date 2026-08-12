/**
 * Auto Librarian — AI Service
 * Chat completions and embeddings via any OpenAI-compatible API.
 * Base URL, chat model, and embedding model are all configurable.
 */

import { AutoLibrarianSettings } from './settings';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatResponse {
  choices: { message: { content: string } }[];
}

interface EmbeddingResponse {
  data: { embedding: number[] }[];
}

export class AIService {
  private apiKey: string;
  private baseUrl: string;
  private chatModel: string;
  private embeddingModel: string;

  constructor(settings: AutoLibrarianSettings) {
    this.apiKey = settings.apiKey;
    this.baseUrl = settings.baseUrl.replace(/\/+$/, '');
    this.chatModel = settings.chatModel;
    this.embeddingModel = settings.embeddingModel;
  }

  /** Update config when user changes settings */
  updateConfig(settings: AutoLibrarianSettings): void {
    this.apiKey = settings.apiKey;
    this.baseUrl = settings.baseUrl.replace(/\/+$/, '');
    this.chatModel = settings.chatModel;
    this.embeddingModel = settings.embeddingModel;
  }

  hasKey(): boolean {
    return !!this.apiKey;
  }

  /** Send a chat completion request */
  async chat(messages: ChatMessage[], temperature = 0.1): Promise<string> {
    if (!this.apiKey) throw new Error('API Key 未配置');

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.chatModel,
        messages,
        temperature,
        max_tokens: 1024,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`API error (${res.status}): ${err}`);
    }

    const data: ChatResponse = await res.json();
    return data.choices[0].message.content;
  }

  /** Get embedding vector for a text string */
  async embed(text: string): Promise<number[]> {
    if (!this.apiKey) throw new Error('API Key 未配置');

    const res = await fetch(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.embeddingModel,
        input: text,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Embedding API error (${res.status}): ${err}`);
    }

    const data: EmbeddingResponse = await res.json();
    return data.data[0].embedding;
  }

  /** Cosine similarity between two vectors */
  static cosineSimilarity(a: number[], b: number[]): number {
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }
}