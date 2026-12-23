// Save points. A small separate git store in .company/saves keeps how the project looked before each step.
// The project's own git, if it has one, is never touched.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const LEFT_OUT = ['.company/', '.git/', 'node_modules/', '.venv/', 'venv/', '__pycache__/', '.next/', 'dist/', 'build/', 'target/', '.cache/', 'Library/', 'Temp/', 'Logs/', 'obj/', '.godot/', '.import/', 'DerivedDataCache/', 'Intermediate/', 'Pods/', '.gradle/', '.dart_tool/', '.env', '.env.*', '*.pem', '*.key', '*.mp4', '*.mov', '*.zip', '*.iso'];

export class SavePoints {
  constructor(root, dir) { this.root = root; this.store = path.join(dir, 'saves'); this.off = null; this.line = Promise.resolve(); }

  git(args, input) {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
    const none = path.join(this.store, 'none'); // never made. Git on Windows cannot read the empty device there
    return new Promise((ok, no) => {
      const p = execFile('git', ['--git-dir', this.store, '--work-tree', this.root, '-c', 'user.name=Village', '-c', 'user.email=village@localhost', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', '-c', 'core.quotepath=false', '-c', 'core.longpaths=true', '-c', `core.hooksPath=${none}`, '-c', 'gc.auto=0', ...args],
        { cwd: this.root, env: { ...env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: none }, timeout: 90000, maxBuffer: 64e6, windowsHide: true }, (e, out, err) => (e ? no(new Error(String(err || e.message).trim().split('\n')[0])) : ok(out)));
      p.stdin.on('error', () => {}); p.stdin.end(input || '');
    });
  }

  /** One thing at a time, because git allows only one writer. */
  turn(run) { const next = this.line.then(run); this.line = next.catch(() => {}); return next; }

  async snapshot(label) {
    if (!fs.existsSync(path.join(this.store, 'HEAD'))) {
      if (path.resolve(this.root) === path.resolve(os.homedir()) || path.resolve(this.root) === path.parse(path.resolve(this.root)).root) throw new Error('This folder is too big to save');
      fs.mkdirSync(this.store, { recursive: true }); await this.git(['init', '-q']);
    }
    fs.mkdirSync(path.join(this.store, 'info'), { recursive: true }); fs.writeFileSync(path.join(this.store, 'info', 'exclude'), `${LEFT_OUT.join('\n')}\n`);
    fs.rmSync(path.join(this.store, 'index.lock'), { force: true });
    await this.git(['add', '-A', '--ignore-errors', '.']).catch((e) => { if (!/ignored|unable to index|adding files failed/i.test(e.message)) throw e; });
    await this.git(['commit', '-q', '--allow-empty', '--no-verify', '-F', '-'], label || 'save');
    return (await this.git(['rev-parse', 'HEAD'])).trim();
  }

  /** Returns the id of the save point, or null when this computer or folder cannot keep them. */
  save(label) {
    if (this.off) return Promise.resolve(null);
    return this.turn(() => this.snapshot(label)).catch((e) => { this.off = e.message; return null; });
  }

  /** Puts the project back. First saves how it is now, so this can be taken back too. */
  back(id) {
    if (!/^[0-9a-f]{40}$/.test(id || '')) return Promise.reject(new Error('No such save point'));
    return this.turn(async () => {
      const now = await this.snapshot('before going back');
      const list = (await this.git(['diff', '--name-status', '--no-renames', '-z', id, now])).split('\0').filter(Boolean); const made = []; const changed = [];
      for (let i = 0; i < list.length; i += 2) (list[i] === 'A' ? made : changed).push(list[i + 1]);
      if (changed.length) await this.git(['checkout', '-q', id, '--pathspec-from-file=-', '--pathspec-file-nul'], changed.map((f) => `:(literal)${f}`).join('\0'));
      for (const f of made) { fs.rmSync(path.join(this.root, f), { force: true }); for (let d = path.dirname(f); d !== '.'; d = path.dirname(d)) { try { fs.rmdirSync(path.join(this.root, d)); } catch { break; } } }
      await this.snapshot('went back'); return { now, files: made.length + changed.length };
    });
  }
}
