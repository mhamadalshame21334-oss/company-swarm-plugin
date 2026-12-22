// Which steps are worth a question before they happen. Claude Code's own permission rules still apply on top.
import path from 'node:path';

const DELETE = [/(^|[;&|(]\s*|\bsudo\s+|\bxargs\s+(-\S+\s+)*)(rm|rmdir|unlink|shred|trash)\s/, /\bfind\b.*\s-delete\b/, /\bgit\s+(-C\s+\S+\s+)?(clean|reset\s+--hard|checkout\s+--|restore\b|branch\s+-D|stash\s+(drop|clear))/, /\bRemove-Item\b/i, /(^|[;&|]\s*)(del|erase)\s/i, /\bdrop\s+(table|database|schema)\b/i, /\btruncate\s+(table|-s)/i];
const INSTALL = [/\b(npm|pnpm|yarn|bun)\s+(-\S+\s+)*(i|install|add|create|dlx)\b/, /\bnpx\s/, /\bbunx\s/, /\bpip3?\s+install\b/, /\buv\s+(add|pip\s+install|tool\s+install)\b/, /\b(brew|apt|apt-get|dnf|yum|pacman|choco|winget|scoop)\s+(-\S+\s+)*(install|add|-S)\b/, /\b(cargo|go|gem|composer)\s+(install|add|get|require)\b/, /\bcurl\b.*\|\s*(sudo\s+)?(ba|z)?sh\b/];
const ONLINE = [/\bgit\s+(-C\s+\S+\s+)?push\b/, /\bgh\s+(pr|issue|release|repo|gist|api|workflow)\b/, /\b(npm|pnpm|yarn|cargo)\s+publish\b/, /\btwine\s+upload\b/, /\b(vercel|netlify|firebase|flyctl|fly|heroku|wrangler|surge|railway)\b/, /\bdocker\s+push\b/, /\b(scp|rsync|ssh|sftp)\s/, /\bcurl\b.*(\s-(X\s*)?(POST|PUT|PATCH|DELETE)\b|\s-X\s*(POST|PUT|PATCH|DELETE)|\s(-d|--data\S*|-F|--form|-T|--upload-file)\b)/, /\b(aws|gcloud|az|kubectl|terraform)\s/];
const WRITERS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);

export const fileOf = (input = {}) => input.file_path || input.notebook_path || input.path || '';

export function inside(root, file) {
  const rel = path.relative(path.resolve(root), path.resolve(root, file));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

/** Returns 'delete' | 'install' | 'online' | 'outside' or null. */
export function riskOf(tool, input = {}, root = process.cwd()) {
  if (WRITERS.has(tool)) return fileOf(input) && !inside(root, fileOf(input)) ? 'outside' : null;
  if (tool !== 'Bash' && tool !== 'PowerShell') return null;
  const command = String(input.command || '');
  if (DELETE.some((r) => r.test(command))) return 'delete';
  if (ONLINE.some((r) => r.test(command))) return 'online';
  if (INSTALL.some((r) => r.test(command))) return 'install';
  return null;
}
