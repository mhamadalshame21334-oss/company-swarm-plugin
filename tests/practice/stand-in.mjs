// A scripted stand-in for the model, so the whole practice game can be checked without using anybody's plan.
import http from 'node:http';
import path from 'node:path';

const V = 'mcp__plugin_company_village__village_';
const use = (name, input = {}) => ({ type: 'tool_use', name, input }); const village = (name, input) => use(V + name, input); const say = (text) => ({ type: 'text', text });
const textOf = (m) => (typeof m.content === 'string' ? m.content : (m.content || []).map((c) => c.text || (c.type === 'tool_result' ? (typeof c.content === 'string' ? c.content : (c.content || []).map((x) => x.text || '').join('')) : '')).join('\n'));

export function standIn(root) {
  const at = (...p) => path.join(root, ...p); const ready = new Set();
  async function* lead(tools) {
    yield village('open', { browser: false }); yield village('wait');
    yield village('propose', { size: 'medium', why: 'The rules and the screen are two separate parts.', people: [{ worker: 'gameplay-dev' }, { worker: 'game-artist', model: 'sonnet' }], steps: [{ id: 'S1', title: 'Write the rules', owner: 'gameplay-dev', files: ['scripts/daily_reward.gd'], acceptance: ['A day can be taken once'] }, { id: 'S2', title: 'Make the screen', owner: 'game-artist', files: ['scenes/daily_reward.tscn'] }] });
    yield village('wait');
    for (const [step, worker, files] of [['S1', 'gameplay-dev', ['scripts/daily_reward.gd']], ['S2', 'game-artist', ['scenes/daily_reward.tscn']]]) { yield village('step', { id: step, status: 'in_progress', files }); yield use('Agent', { subagent_type: 'company:worker', model: 'sonnet', description: 'Build a part', prompt: `Worker: ${worker}\nBuild it` }); }
    while (ready.size < 2) yield say('The team is working.');
    for (const id of ['S1', 'S2']) { yield village('step', { id, status: 'qa' }); yield village('step', { id, status: 'done' }); }
    yield village('result', { title: 'The daily reward is in', summary: 'Rules and screen.' }); yield village('wait');
    yield village('plan', { steps: [{ id: 'S1' }, { id: 'S2' }, { id: 'S3', title: 'Delete the old picture', owner: 'pm' }] }); yield village('step', { id: 'S3', status: 'in_progress' });
    const file = 'art/old_hero.txt'; yield tools.has('PowerShell') ? use('PowerShell', { command: `Remove-Item -Force ${file}`, description: 'Delete the old picture' }) : use('Bash', { command: `rm -f ${file}`, description: 'Delete the old picture' });
    yield village('step', { id: 'S3', status: 'done' }); yield village('wait'); yield say('Good bye.');
  }
  async function* worker(who) {
    yield use('Read', { file_path: at('scripts', 'hero.gd') });
    if (who === 'gameplay-dev') yield use('Write', { file_path: at('scripts', 'daily_reward.gd'), content: 'class_name DailyReward\nextends RefCounted\n' });
    else { yield use('Write', { file_path: at('scripts', 'daily_reward.gd'), content: 'not mine' }); yield use('Write', { file_path: at('scenes', 'daily_reward.tscn'), content: '[gd_scene format=3]\n[node name="DailyReward" type="Control"]\n' }); }
    ready.add(who); yield say('My part is ready.');
  }
  const talks = new Map(); let n = 0; const usage = { input_tokens: 1500, cache_creation_input_tokens: 500, cache_read_input_tokens: 20000, output_tokens: 400 };
  const server = http.createServer((q, r) => { const parts = []; q.on('data', (c) => parts.push(c)); q.on('end', async () => {
    let b = {}; try { b = JSON.parse(Buffer.concat(parts)); } catch { /* not a question for the model */ }
    if (!/\/v1\/messages(\?|$)/.test(q.url)) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"input_tokens":100}'); }
    let c = say('ok');
    if (b.tools?.length) { const who = /^\s*Worker:\s*([\w-]+)/m.exec(textOf(b.messages[0]))?.[1] || 'pm'; if (!talks.has(who)) talks.set(who, who === 'pm' ? lead(new Set(b.tools.map((t) => t.name))) : worker(who)); c = (await talks.get(who).next()).value || say('Done.'); }
    const send = (event, data) => r.write(`event: ${event}\ndata: ${JSON.stringify({ type: event, ...data })}\n\n`); const tool = c.type === 'tool_use'; n += 1;
    r.writeHead(200, { 'content-type': 'text/event-stream' }); send('message_start', { message: { id: `msg_${n}`, type: 'message', role: 'assistant', model: b.model, content: [], stop_reason: null, usage } });
    send('content_block_start', { index: 0, content_block: tool ? { type: 'tool_use', id: `toolu_${n}`, name: c.name, input: {} } : { type: 'text', text: '' } }); send('content_block_delta', { index: 0, delta: tool ? { type: 'input_json_delta', partial_json: JSON.stringify(c.input) } : { type: 'text_delta', text: c.text } });
    send('content_block_stop', { index: 0 }); send('message_delta', { delta: { stop_reason: tool ? 'tool_use' : 'end_turn' }, usage: { output_tokens: 400 } }); send('message_stop', {}); r.end();
  }); });
  return new Promise((ok) => { server.listen(0, '127.0.0.1', () => ok(server.address().port)); });
}
