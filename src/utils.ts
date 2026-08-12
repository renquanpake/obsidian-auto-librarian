/**
 * Auto Librarian — Shared Constants and Helpers
 * No personal info, no hardcoded keys. All API config comes from settings.
 */

/** Vault directory categories for keyword-based classification */
export const VAULT_CATEGORIES = [
  { name: '工具配置', keywords: ['api', '配置', 'key', 'token', 'mcp', '工具', 'cli', '安装', '环境变量'] },
  { name: '工作', keywords: ['项目', '任务', '开发', 'bug', '修复', '功能', 'pr', '提交', '部署'] },
  { name: '学习', keywords: ['学习', '教程', '笔记', '原理', '源码', '算法', '架构', '论文'] },
  { name: '人物', keywords: ['用户信息', '偏好', '称呼', '个人'] },
  { name: '对话记忆', keywords: ['会话', '对话', '讨论', '交流', '沟通'] },
  { name: '我的设想', keywords: ['设想', '想法', '计划', '蓝图', '设计'] },
  { name: '存档', keywords: ['旧版', '备份', '历史', 'archive', 'bak'] },
];

/** Default API configuration (overridable in settings) */
export const DEFAULT_BASE_URL = 'https://api.siliconflow.cn/v1';
export const DEFAULT_CHAT_MODEL = 'deepseek-ai/DeepSeek-V4-Flash';
export const DEFAULT_EMBEDDING_MODEL = 'BAAI/bge-m3';

/** System prompt for AI classification */
export const CLASSIFY_SYSTEM_PROMPT = `你是一个 Obsidian 笔记分类助手。分析笔记内容，返回 JSON：
{
  "category": "工具配置|工作|学习|人物|对话记忆|我的设想|存档|其他",
  "is_log": true/false,
  "tags": ["标签1", "标签2"],
  "summary": "一句话总结",
  "suggested_links": ["相关笔记文件名"]
}
只返回 JSON，不要多余文字。`;

/** Regex patterns for detecting 流水账 (daily-log) lines */
export const LOG_PATTERNS = [
  /^(今天|昨天|明天|\d{4}[年\-]\d{1,2}[月\-]\d{1,2})/,
  /^(早上|下午|晚上|上午)\s*(好|做了|看了|写了|改了|修了|加了|删了|更新了)/,
  /^(完成了|开始了|结束了|继续|暂停|重启)/,
  /^(开会|讨论|同步|对齐|过了一遍|看了一遍)/,
  /^(升级|更新|安装|卸载|配置|调试)\s*(了|完成|完毕)/,
  /刚刚|刚才|之前|后来|然后|接着|最后/,
  /没什么|就这样|先这样|差不多了/,
];

/** Split long text into chunks for embedding */
export function chunkText(text: string, maxLen = 8000): string[] {
  const chunks: string[] = [];
  let current = '';
  for (const line of text.split('\n')) {
    if (current.length + line.length > maxLen && current.length > 0) {
      chunks.push(current);
      current = '';
    }
    current += line + '\n';
  }
  if (current.trim()) chunks.push(current);
  return chunks;
}