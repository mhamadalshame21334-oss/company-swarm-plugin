// All companies of this person, side by side. Each project writes one small card of its own, companies/<id>.json, and never the card of another
// project, so two projects can not get in each other's way. The project itself, its people and its plan stay in its own .company folder.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { linksOf } from '../../public/village/structure.js';

const cut = (s, n) => String(s ?? '').slice(0, n);
const real = (p) => { try { return fs.realpathSync.native(p); } catch { return path.resolve(p); } };
export const idOf = (root) => createHash('sha256').update(process.platform === 'win32' ? real(root).toLowerCase() : real(root)).digest('hex').slice(0, 16);
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

/** A small picture of a company: floors, people, cables and how far it is. No file contents, no keys, no messages. */
export function cardOf(state, { root } = {}) {
  const all = Object.values(state.agents); const steps = state.plan.stories; const busy = all.some((a) => a.status === 'working');
  return { v: 1, id: root && idOf(root), name: cut(state.project.name, 60), root, since: state.since, at: new Date().toISOString(), phase: state.phase, structure: state.structure || '', state: state.questions.length ? 'ask' : !state.connected ? 'closed' : busy ? 'working' : state.phase === 'finished' ? 'done' : 'ready',
    steps: { done: steps.filter((s) => s.status === 'done').length, all: steps.length },
    floors: Object.values(state.companies).sort((a, b) => a.plotIndex - b.plotIndex).map((c) => ({ id: c.id, template: c.template, name: c.name })),
    people: all.map((a) => ({ id: a.id, name: a.name, title: a.title, role: a.rolePreset, floor: a.companyId, model: a.llmModel, status: a.status, doing: cut(steps.find((s) => s.owner === a.id && s.status === 'in_progress')?.title || a.brief, 120) })), links: linksOf(state).map(({ a, b, k }) => ({ a, b, k })) };
}

export class Companies {
  constructor(shared) { this.dir = path.join(shared, 'companies'); }

  write(card) { fs.mkdirSync(this.dir, { recursive: true }); const f = path.join(this.dir, `${card.id}.json`); const text = JSON.stringify(card); const tmp = `${f}.${process.pid}.tmp`; fs.writeFileSync(tmp, text); fs.renameSync(tmp, f); }
  one(id) { return /^[0-9a-f]{16}$/.test(id) ? readJson(path.join(this.dir, `${id}.json`)) : null; }
  /** Every company, the oldest first, so that each keeps its place on the square. */
  list() {
    let files = []; try { files = fs.readdirSync(this.dir).filter((f) => /^[0-9a-f]{16}\.json$/.test(f)); } catch { /* none yet */ }
    return files.map((f) => readJson(path.join(this.dir, f))).filter((c) => c?.v === 1 && c.id && c.root && Array.isArray(c.people)).map((c) => { const open = this.door(c); const here = fs.existsSync(c.root); return { ...c, open: !!open, missing: !here, state: open ? c.state : 'closed' }; }).sort((a, b) => (a.since || '').localeCompare(b.since || '') || a.id.localeCompare(b.id));
  }

  /** The address of a company whose Claude Code is open right now. */
  door(card) { const d = readJson(path.join(card.root, '.company', 'village.json')); if (!d) return null; try { process.kill(d.pid, 0); } catch (e) { if (e.code !== 'EPERM') return null; } return d; }
  url(id) { const c = this.one(id); const d = c && this.door(c); return d ? `http://localhost:${d.port}/village/#key=${d.key}&in=1` : null; }
  /** Takes the building off the square. The project and its files stay as they are. */
  forget(id) { const c = this.one(id); if (c && !this.door(c)) fs.rmSync(path.join(this.dir, `${id}.json`), { force: true }); }

  /** A new, empty project with its own building. where: the folder it goes in. */
  create(name, where) {
    const title = cut(String(name || '').replace(/\s+/g, ' ').trim(), 60); const folder = title.replace(/[<>:"/\\|?*\x00-\x1f]/g, '').replace(/[. ]+$/, '').replace(/^\.+/, ''); if (!folder || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(folder)) throw new Error('Give the project a name');
    const base = where ? path.resolve(String(where)) : path.join(os.homedir(), 'Projects'); if (where && !path.isAbsolute(String(where))) throw new Error('Give the whole path of the folder'); if (where && !fs.existsSync(base)) throw new Error('That folder does not exist');
    const root = path.join(base, folder); if (fs.existsSync(root) && fs.readdirSync(root).length) throw new Error('There is already a folder with this name');
    fs.mkdirSync(root, { recursive: true }); const at = new Date().toISOString(); const card = { v: 1, id: idOf(root), name: title, root: real(root), since: at, at, phase: 'empty', structure: '', state: 'closed', steps: { done: 0, all: 0 }, floors: [{ id: 'main-hq', template: 'product_hq', name: 'Leadership' }], people: [], links: [] };
    this.write(card); return card;
  }
}

const START = '/company:company';
/** Links that open Claude Code in the folder of a company, with the command already typed. */
export const linksTo = (root) => ({ desktop: `claude://code/new?q=${encodeURIComponent(START)}&folder=${encodeURIComponent(root)}`, terminal: `claude-cli://open?q=${encodeURIComponent(START)}&cwd=${encodeURIComponent(root)}` });
