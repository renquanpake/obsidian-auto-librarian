/**
 * Auto Librarian v1.0.0 — Shareable GitHub version.
 * No hardcoded keys or personal paths. All config is in the settings tab.
 * Ponytail: minimal, clean, YAGNI.
 */

import { Plugin, Notice, Modal, App } from 'obsidian';
import { AIService } from './ai-service';
import { Librarian } from './embedder';
import { organizeNote } from './organizer';
import { classifyNoteContent } from './classifier';
import { analyzeLogRatio } from './cleaner';
import {
  AutoLibrarianSettings, DEFAULT_SETTINGS, AutoLibrarianSettingTab,
} from './settings';

const COOLDOWN_MS = 5 * 60 * 1000;

class LibrarianChatModal extends Modal {
  private msgs: { role: string; content: string }[] = [];
  private chatEl!: HTMLElement;
  private inputEl!: HTMLTextAreaElement;
  private busy = false;

  constructor(app: App, private plugin: AutoLibrarianPlugin) {
    super(app);
    this.modalEl.style.width = '650px';
    this.modalEl.style.maxHeight = '85vh';
  }

  onOpen() {
    const { contentEl } = this;
    const h = contentEl.createDiv();
    h.createEl('h2', { text: '\u{1F4DA} \u56FE\u4E66\u7BA1\u7406\u5458' });

    const actions = h.createDiv();
    const btnStyle = (
      'padding:6px 12px;border-radius:6px;' +
      'border:1px solid var(--background-modifier-border);' +
      'background:var(--background-secondary);cursor:pointer;' +
      'font-size:13px;margin:4px;'
    );
    const btns: [string, () => void][] = [
      ['\u{1F4C1} \u6574\u7406', () => this.doOrganize()],
      ['\u{1F4C4} \u5206\u6790', () => this.doAnalyze()],
      ['\u{1F9F9} \u6D41\u6C34\u8D26', () => this.doScan()],
      ['\u{1F50D} \u76F8\u5173', () => this.doRelated()],
    ];
    for (let i = 0; i < btns.length; i++) {
      const [lbl, fn] = btns[i];
      const b = actions.createEl('button', { text: lbl });
      b.style.cssText = btnStyle;
      b.addEventListener('click', fn);
    }

    this.chatEl = contentEl.createDiv();
    this.chatEl.style.cssText = (
      'height:350px;overflow-y:auto;' +
      'border:1px solid var(--background-modifier-border);' +
      'border-radius:8px;padding:12px;margin:12px 0;' +
      'background:var(--background-primary);'
    );
    this.addMsg(
      '\u4F60\u597D\uFF01\u6211\u662F \u{1F4DA} \u56FE\u4E66\u7BA1\u7406\u5458\uFF0C\u53EF\u4EE5\u5E2E\u4F60\uFF1A\n\n' +
      '\u2022 \u{1F4C1} \u6574\u7406\u5168\u90E8\u7B14\u8BB0 \u2014 AI\u5206\u7C7B+\u53BB\u6D41\u6C34\u8D26+\u5173\u8054 (5\u5206\u949F\u51B7\u5374)\n' +
      '\u2022 \u{1F4C4} \u5206\u6790\u5F53\u524D\u7B14\u8BB0 \u2014 \u5206\u7C7B\u548C\u6D41\u6C34\u8D26\u5360\u6BD4\n' +
      '\u2022 \u{1F50D} \u67E5\u627E\u76F8\u5173\u7B14\u8BB0 \u2014 \u8BED\u4E49\u641C\u7D22\n' +
      '\u2022 \u{1F4AC} \u81EA\u7531\u63D0\u95EE \u2014 \u95EE\u6211\u7B14\u8BB0\u76F8\u5173\u95EE\u9898\n\n' +
      '\u70B9\u5FEB\u6377\u6309\u94AE\u6216\u6253\u5B57 \u{1F446}'
    );

    const inputArea = contentEl.createDiv();
    inputArea.style.cssText = 'display:flex;gap:8px;align-items:flex-end;';
    this.inputEl = inputArea.createEl('textarea', {
      attr: { placeholder: '\u95EE\u70B9\u4EC0\u4E48\u2026' },
    });
    this.inputEl.style.cssText = (
      'flex:1;min-height:40px;max-height:120px;resize:vertical;' +
      'padding:8px;border-radius:6px;' +
      'border:1px solid var(--background-modifier-border);' +
      'background:var(--background-primary);font-size:14px;'
    );
    const sendBtn = inputArea.createEl('button', { text: '\u53D1\u9001' });
    sendBtn.style.cssText = (
      'padding:8px 16px;border-radius:6px;border:none;' +
      'background:var(--interactive-accent);color:var(--text-on-accent);' +
      'cursor:pointer;font-weight:bold;height:40px;'
    );
    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(); }
    });
    sendBtn.addEventListener('click', () => this.send());
  }

  private async send() {
    if (this.busy) return;
    const text = this.inputEl.value.trim();
    if (!text) return;
    this.inputEl.value = '';
    this.pushMsg(text, 'user');
    this.busy = true;
    try { await this.route(text); } catch (e: any) { this.addMsg('\u9519\u8BEF: ' + e.message); }
    this.busy = false;
  }

  private async route(q: string) {
    const l = q.toLowerCase();
    if (l.includes('\u6574\u7406') || l.includes('organize')) return this.doOrganize();
    if (l.includes('\u5206\u6790') || l.includes('\u5F53\u524D')) return this.doAnalyze();
    if (l.includes('\u6D41\u6C34') || l.includes('\u65E5\u5FD7') || l.includes('log')) return this.doScan();
    if (l.includes('\u76F8\u5173') || l.includes('\u76F8\u4F3C') || l.includes('\u67E5\u627E')) return this.doRelated();
    this.addMsg('\u{1F914} \u601D\u8003\u4E2D...', true);
    try { this.updateLast(await this.plugin.ask(q)); }
    catch { this.updateLast('AI\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5API Key\u3002'); }
  }

  private async doOrganize() {
    const now = Date.now();
    if (this.plugin.lastRun && (now - this.plugin.lastRun) < COOLDOWN_MS) {
      const m = Math.ceil((COOLDOWN_MS - (now - this.plugin.lastRun)) / 60000);
      return this.addMsg('\u23F3 \u51B7\u5374\u4E2D\uFF0C\u8FD8\u9700' + m + '\u5206\u949F');
    }
    this.addMsg('\u{1F4DA} \u6574\u7406\u4E2D...', true);
    this.plugin.lastRun = now;
    try { this.updateLast(await this.plugin.runOrganize()); }
    catch (e: any) { this.updateLast('\u274C ' + e.message); }
  }

  private async doAnalyze() {
    const r = await this.plugin.analyzeNote();
    this.addMsg(r || '\u26A0\uFE0F \u8BF7\u5148\u6253\u5F00\u4E00\u7BC7\u7B14\u8BB0\u3002');
  }

  private async doScan() {
    this.addMsg('\u{1F9F9} \u626B\u63CF\u4E2D...', true);
    this.updateLast((await this.plugin.scanLogs()) || '\u2705 \u672A\u53D1\u73B0\u9AD8\u6D41\u6C34\u8D26\u7B14\u8BB0');
  }

  private async doRelated() {
    const f = this.app.workspace.getActiveFile();
    if (!f) return this.addMsg('\u26A0\uFE0F \u8BF7\u5148\u6253\u5F00\u4E00\u7BC7\u7B14\u8BB0\u3002');
    this.addMsg('\u{1F50D} \u67E5\u627E\u4E2D...', true);
    try {
      const content = await this.app.vault.read(f);
      const notes = this.plugin.getAllNotes();
      const links = await this.plugin.lib!.suggestLinks(f.basename, content, notes, 5);
      if (!links.length) return this.updateLast('\u672A\u627E\u5230\u76F8\u5173\u7B14\u8BB0\u3002');
      this.updateLast(
        '\u{1F517} **\u4E0E\u300C' + f.basename + '\u300D\u76F8\u5173:**\n\n' +
        links.map(l => '\u2022 [[' + l.title + ']] \u2014 ' + l.reason).join('\n')
      );
    } catch { this.updateLast('\u67E5\u627E\u5931\u8D25\u3002'); }
  }

  private pushMsg(text: string, role: string) {
    this.msgs.push({ role, content: text });
    this.render();
  }

  private addMsg(text: string, temporary = false) {
    if (temporary) {
      const last = this.msgs[this.msgs.length - 1];
      if (last && last.role === 'assistant' && last.content.endsWith('...')) {
        last.content = text; this.render(); return;
      }
    }
    this.msgs.push({ role: 'assistant', content: text });
    this.render();
  }

  private updateLast(text: string) {
    const last = this.msgs[this.msgs.length - 1];
    if (last) { last.content = text; this.render(); }
  }

  private render() {
    this.chatEl.empty();
    for (const m of this.msgs) {
      const d = this.chatEl.createDiv();
      d.style.cssText = (
        'margin:8px 0;padding:8px 12px;border-radius:8px;' +
        'max-width:90%;line-height:1.5;font-size:14px;' +
        'white-space:pre-wrap;' +
        (m.role === 'user'
          ? 'background:var(--interactive-accent);color:var(--text-on-accent);margin-left:auto;'
          : 'background:var(--background-secondary);color:var(--text-normal);margin-right:auto;')
      );
      d.setText(m.content);
    }
    this.chatEl.scrollTo(0, this.chatEl.scrollHeight);
  }

  onClose() { this.contentEl.empty(); }
}

export default class AutoLibrarianPlugin extends Plugin {
  private pluginSettings: AutoLibrarianSettings = DEFAULT_SETTINGS;
  private ai!: AIService;
  public lib!: Librarian;
  public lastRun = 0;
  private noteCache: { path: string; title: string; content: string }[] = [];

  async onload() {
    await this.loadSettings();
    this.ai = new AIService(this.pluginSettings);
    this.lib = new Librarian(this.ai);

    const sb = this.addStatusBarItem();
    sb.setText('\u{1F4DA} Auto Librarian');
    sb.addClass('auto-librarian-status-btn');
    sb.onClickEvent(() => new LibrarianChatModal(this.app, this).open());

    this.addRibbonIcon('book-open', '\u{1F4DA} \u6253\u5F00\u56FE\u4E66\u7BA1\u7406\u5458', () => {
      new LibrarianChatModal(this.app, this).open();
    });

    this.addCommand({
      id: 'auto-librarian-open',
      name: '\u{1F4DA} \u6253\u5F00\u56FE\u4E66\u7BA1\u7406\u5458',
      callback: () => new LibrarianChatModal(this.app, this).open(),
    });
    this.addCommand({
      id: 'auto-librarian-organize',
      name: '\u{1F4C1} \u6574\u7406\u5168\u90E8\u7B14\u8BB0',
      callback: async () => { const r = await this.runOrganize(); new Notice(r, 8000); },
    });

    this.addSettingTab(new AutoLibrarianSettingTab(
      this.app, this as unknown as Plugin, this.pluginSettings,
      async (s) => {
        this.pluginSettings = s;
        await this.saveData(this.pluginSettings);
        this.ai.updateConfig(this.pluginSettings);
      },
    ));
  }

  onunload() {}

  async loadSettings() {
    this.pluginSettings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  getAllNotes() { return this.noteCache; }

  async ask(q: string): Promise<string> {
    if (!this.ai.hasKey()) return '\u26A0\uFE0F \u8BF7\u5728\u8BBE\u7F6E\u4E2D\u914D\u7F6E API Key\u3002';
    const files = this.app.vault.getMarkdownFiles();
    const info = files.map(f => '- ' + f.path).slice(0, 30).join('\n');
    return this.ai.chat([
      { role: 'system', content: '\u4F60\u662FObsidian\u7B14\u8BB0\u5E93\u7684\u56FE\u4E66\u7BA1\u7406\u5458\u3002\u5F15\u7528\u7B14\u8BB0\u7528[[\u6587\u4EF6\u540D]]\u3002\u7B80\u6D01\u3002\u4E2D\u6587\u3002' },
      { role: 'user', content: '\u7B14\u8BB0\u5E93:\n' + info + '\n\n\u95EE\u9898: ' + q },
    ], 0.3);
  }

  async runOrganize(): Promise<string> {
    if (!this.ai.hasKey()) return '\u26A0\uFE0F \u8BF7\u914D\u7F6E API Key';
    const now = Date.now();
    if (this.lastRun && (now - this.lastRun) < COOLDOWN_MS) {
      return '\u23F3 \u51B7\u5374\u4E2D\uFF0C\u8FD8\u9700' +
        Math.ceil((COOLDOWN_MS - (now - this.lastRun)) / 60000) + '\u5206\u949F';
    }
    this.lastRun = now;

    const files = this.app.vault.getMarkdownFiles();
    let moved = 0, cleaned = 0, archived = 0, linked = 0, skipped = 0;
    const errors: string[] = [];

    this.noteCache = await Promise.all(files.map(async f => ({
      path: f.path, title: f.basename, content: await this.app.vault.read(f),
    })));
    const valid = this.noteCache.filter(n => n.content.length > 20);

    if (this.pluginSettings.enableLibrarian) await this.lib.buildIndex(valid);

    for (const n of valid) {
      try {
        const r = await organizeNote(this.ai, this.lib, n.path, n.title, n.content, valid);
        switch (r.action) {
          case 'moved': moved++; break;
          case 'cleaned': cleaned++; break;
          case 'archived': archived++; break;
          case 'linked': linked++; break;
          case 'skipped': skipped++; break;
        }
      } catch (e: any) { errors.push(n.title + ': ' + e.message); }
    }

    const summary =
      '\u{1F4CA} **\u6574\u7406\u5B8C\u6210!**\n' +
      '\u{1F4C1} \u5EFA\u8BAE\u79FB\u52A8: ' + moved + '\n' +
      '\u{1F9F9} \u6E05\u7406\u6D41\u6C34\u8D26: ' + cleaned + '\n' +
      '\u{1F5C4}\uFE0F \u5EFA\u8BAE\u5F52\u6863: ' + archived + '\n' +
      '\u{1F517} \u63A8\u8350\u5173\u8054: ' + linked + '\n' +
      '\u23ED\uFE0F \u65E0\u9700\u5904\u7406: ' + skipped +
      (errors.length ? '\n\n\u26A0\uFE0F \u9519\u8BEF: ' + errors.length + ' \u4E2A' : '');

    const ts = new Date().toISOString().slice(0, 16).replace('T', ' ');
    try {
      await this.app.vault.create(
        '\u5B58\u6863/\u6574\u7406\u62A5\u544A ' + ts + '.md',
        '---\ncreated: ' + ts + '\ntype: auto-librarian-report\n---\n\n# \u6574\u7406\u62A5\u544A\n\n' + summary.replace(/\*\*/g, ''),
      );
    } catch {}

    return summary;
  }

  async analyzeNote(): Promise<string | null> {
    const f = this.app.workspace.getActiveFile();
    if (!f) return null;
    const content = await this.app.vault.read(f);
    const { ratio } = analyzeLogRatio(content);
    let msg =
      '\u{1F4C4} **' + f.basename + '**\n\n' +
      '\u{1F4CF} ' + content.split('\n').length + ' \u884C\n' +
      '\u{1F9F9} \u6D41\u6C34\u8D26: **' + (ratio * 100).toFixed(0) + '%**';
    if (this.ai.hasKey()) {
      try {
        const c = await classifyNoteContent(this.ai, f.basename, content);
        msg += '\n\u{1F4C2} \u5206\u7C7B: **' + c.category + '**';
        msg += '\n\u{1F4DD} ' + (c.summary || '\u65E0\u6458\u8981');
        if (c.is_log) msg += '\n\n\u26A0\uFE0F \u53EF\u80FD\u662F\u7EAF\u6D41\u6C34\u8D26\uFF0C\u5EFA\u8BAE\u5F52\u6863\u3002';
      } catch { msg += '\n\u{1F916} AI \u4E0D\u53EF\u7528'; }
    }
    return msg;
  }

  async scanLogs(): Promise<string | null> {
    const files = this.app.vault.getMarkdownFiles();
    const logs: { file: string; ratio: number }[] = [];
    for (const f of files) {
      const { ratio } = analyzeLogRatio(await this.app.vault.read(f));
      if (ratio > this.pluginSettings.logThreshold) logs.push({ file: f.path, ratio });
    }
    if (!logs.length) return null;
    const top = logs.sort((a, b) => b.ratio - a.ratio).slice(0, 10);
    let msg = '\u{1F9F9} **' + logs.length + ' \u7BC7\u9AD8\u6D41\u6C34\u8D26**\n\n';
    for (const l of top) msg += '\u2022 ' + (l.ratio * 100).toFixed(0) + '% \u2014 ' + l.file + '\n';
    if (logs.length > 10) msg += '\n...\u8FD8\u6709' + (logs.length - 10) + '\u7BC7';
    return msg;
  }
}
