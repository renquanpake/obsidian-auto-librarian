/**
 * Auto Librarian — Settings Tab
 * All API config (key, base URL, models) configurable via Obsidian settings.
 * No hardcoded keys or personal data.
 */

import { PluginSettingTab, Setting, App, Plugin } from 'obsidian';
import { DEFAULT_BASE_URL, DEFAULT_CHAT_MODEL, DEFAULT_EMBEDDING_MODEL } from './utils';

export interface AutoLibrarianSettings {
  apiKey: string;
  baseUrl: string;
  chatModel: string;
  embeddingModel: string;
  autoCleanLogs: boolean;
  logThreshold: number;
  enableLibrarian: boolean;
}

export const DEFAULT_SETTINGS: AutoLibrarianSettings = {
  apiKey: '',
  baseUrl: DEFAULT_BASE_URL,
  chatModel: DEFAULT_CHAT_MODEL,
  embeddingModel: DEFAULT_EMBEDDING_MODEL,
  autoCleanLogs: true,
  logThreshold: 0.3,
  enableLibrarian: true,
};

export class AutoLibrarianSettingTab extends PluginSettingTab {
  private plugin: Plugin;
  private settings: AutoLibrarianSettings;
  private onChanged: (s: AutoLibrarianSettings) => void;

  constructor(
    app: App,
    plugin: Plugin,
    settings: AutoLibrarianSettings,
    onChanged: (s: AutoLibrarianSettings) => void,
  ) {
    super(app, plugin);
    this.plugin = plugin;
    this.settings = settings;
    this.onChanged = onChanged;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl('h2', { text: 'Auto Librarian — 设置' });

    // API Key
    new Setting(containerEl)
      .setName('API Key')
      .setDesc('硅基流动 API Key（必填）。在 https://cloud.siliconflow.cn 获取')
      .addText(text =>
        text
          .setPlaceholder('sk-...')
          .setValue(this.settings.apiKey)
          .onChange(val => {
            this.settings.apiKey = val.trim();
            this.onChanged(this.settings);
          }),
      );

    // Base URL
    new Setting(containerEl)
      .setName('API 地址')
      .setDesc('兼容 OpenAI 格式的 API 基础地址')
      .addText(text =>
        text
          .setPlaceholder(DEFAULT_BASE_URL)
          .setValue(this.settings.baseUrl)
          .onChange(val => {
            this.settings.baseUrl = val.trim() || DEFAULT_BASE_URL;
            this.onChanged(this.settings);
          }),
      );

    // Chat model
    new Setting(containerEl)
      .setName('对话模型')
      .setDesc('用于分类、总结和问答的模型')
      .addText(text =>
        text
          .setPlaceholder(DEFAULT_CHAT_MODEL)
          .setValue(this.settings.chatModel)
          .onChange(val => {
            this.settings.chatModel = val.trim() || DEFAULT_CHAT_MODEL;
            this.onChanged(this.settings);
          }),
      );

    // Embedding model
    new Setting(containerEl)
      .setName('Embedding 模型')
      .setDesc('用于语义搜索和关联推荐的向量模型')
      .addText(text =>
        text
          .setPlaceholder(DEFAULT_EMBEDDING_MODEL)
          .setValue(this.settings.embeddingModel)
          .onChange(val => {
            this.settings.embeddingModel = val.trim() || DEFAULT_EMBEDDING_MODEL;
            this.onChanged(this.settings);
          }),
      );

    // Auto-clean toggle
    new Setting(containerEl)
      .setName('自动去流水账')
      .setDesc('整理时自动清除无意义的日常记录内容')
      .addToggle(toggle =>
        toggle.setValue(this.settings.autoCleanLogs).onChange(val => {
          this.settings.autoCleanLogs = val;
          this.onChanged(this.settings);
        }),
      );

    // Log threshold slider
    new Setting(containerEl)
      .setName('流水账阈值')
      .setDesc('当流水账行占比超过此值时执行清理（0–1）')
      .addSlider(slider =>
        slider
          .setLimits(0.1, 0.9, 0.1)
          .setValue(this.settings.logThreshold)
          .setDynamicTooltip()
          .onChange(val => {
            this.settings.logThreshold = val;
            this.onChanged(this.settings);
          }),
      );

    // Librarian toggle
    new Setting(containerEl)
      .setName('语义关联（图书管理员）')
      .setDesc('启用后分析笔记内容，自动推荐相关笔记链接')
      .addToggle(toggle =>
        toggle.setValue(this.settings.enableLibrarian).onChange(val => {
          this.settings.enableLibrarian = val;
          this.onChanged(this.settings);
        }),
      );

    containerEl.createEl('hr');
    containerEl.createEl('p', {
      text: 'Auto Librarian v1.0.0 — 接入硅基流动 API，默认模型 deepseek-ai/DeepSeek-V4-Flash + BAAI/bge-m3',
      cls: 'setting-item-description',
    });
  }
}