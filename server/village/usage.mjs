// Real token counts, read from the transcripts Claude Code writes on this computer.
import fs from 'node:fs';
import path from 'node:path';

// Each step reads the whole conversation again. That text comes from a cache at a tenth of the normal price, but it uses the plan too.
export const AGAIN = 0.1;

export const subagentTranscript = (main, agentId) => path.join(main.replace(/\.jsonl$/, ''), 'subagents', `agent-${agentId}.jsonl`);

// Follows one transcript and only reads what was added since last time.
export class TranscriptMeter {
  constructor(file, { fromEnd = false } = {}) {
    this.file = file; this.rest = ''; this.seen = new Map(); this.offset = 0; this.first = null; this.model = null;
    if (fromEnd) try { this.offset = fs.statSync(file).size; } catch { /* not written yet */ }
  }

  read() {
    let size; try { size = fs.statSync(this.file).size; } catch { return this.total(); }
    if (size <= this.offset) return this.total();
    const buffer = Buffer.alloc(size - this.offset); const fd = fs.openSync(this.file, 'r');
    try { this.offset += fs.readSync(fd, buffer, 0, buffer.length, this.offset); } finally { fs.closeSync(fd); }
    // Cut on the last line break as bytes, so a letter split between two reads stays whole
    const all = Buffer.concat([this.tail || Buffer.alloc(0), buffer]); const end = all.lastIndexOf(10) + 1;
    this.tail = all.subarray(end);
    for (const line of all.subarray(0, end).toString('utf8').split('\n')) this.take(line);
    return this.total();
  }

  take(line) {
    let row; try { row = JSON.parse(line); } catch { return; }
    const m = row.message;
    if (!this.first && row.type === 'user' && m) this.first = typeof m.content === 'string' ? m.content : (m.content || []).map((c) => c.text || '').join('\n');
    if (row.type !== 'assistant' || !m?.usage || !m.id) return;
    if (m.model && !m.model.startsWith('<')) this.model = m.model;
    this.seen.set(m.id, m.usage); // one answer can take several lines, and the last one is complete
  }

  total() {
    const t = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, totalTokens: 0 };
    for (const u of this.seen.values()) {
      t.inputTokens += (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0);
      t.outputTokens += u.output_tokens || 0; t.cacheReadTokens += u.cache_read_input_tokens || 0;
    }
    t.totalTokens = t.inputTokens + t.outputTokens + Math.round(t.cacheReadTokens * AGAIN);
    return t;
  }
}
