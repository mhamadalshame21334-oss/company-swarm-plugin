// Interactive multi-wave company sprint demo choreographer.
// Automatically stops if real live Antigravity telemetry arrives.

export class DemoChoreographer {
  constructor(store) {
    this.store = store;
    this.timer = null;
    this.stepIdx = 0;
  }

  getSteps() {
    return [
      () => {
        this.store.syncPlan({
          phase: 'Wave 1: Glass War Room Discovery & Spec',
          stories: [
            { id: 'S1', title: 'Draft launch PRD & scope boundaries', status: 'in_progress', owner: 'pm', acceptance: ['Clear MVP & non-goals', 'Risk notes added'] },
            { id: 'S2', title: 'Prioritize Sprint 01 Kanban stories', status: 'in_progress', owner: 'po', acceptance: ['Acceptance checklist on every story'] },
            { id: 'S3', title: 'Define API, WS & MCP contracts', status: 'backlog', owner: 'architect', acceptance: ['Disjoint file ownership'] },
            { id: 'S4', title: 'Design HD-2D palette & drawer polish', status: 'backlog', owner: 'designer', acceptance: ['High contrast across Day/Night'] },
            { id: 'S5', title: 'Build A* navigation & live 3D monitors', status: 'backlog', owner: 'frontend-dev', acceptance: ['Smooth room walks'] },
            { id: 'S6', title: 'Wire 1-on-1 chat & directive inbox', status: 'backlog', owner: 'backend-dev', acceptance: ['<150ms instant reply'] },
            { id: 'S7', title: 'Package cross-platform installers', status: 'backlog', owner: 'worker', acceptance: ['install.ps1 & install.sh clean'] },
            { id: 'S8', title: 'Execute full E2E QA & WebGL checks', status: 'backlog', owner: 'qa-verifier', acceptance: ['Zero console errors'] },
          ],
        });
        this.store.updateAgent('pm', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Presenting MVP scope on the War Room whiteboard', incrementStep: 1 });
        this.store.updateAgent('po', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Writing acceptance criteria for Sprint 01', incrementStep: 1 });
        this.store.updateAgent('architect', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Mapping module contracts with PM & PO', incrementStep: 1 });
        this.store.updateAgent('designer', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Sketching warm espresso loft palette & HUD layout', incrementStep: 1 });
        this.store.updateAgent('frontend-dev', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Grabbing espresso while Wave 1 finalizes spec' });
        this.store.updateAgent('backend-dev', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Waiting (zero tokens) for API contract handoff' });
        this.store.updateAgent('worker', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Idle in Espresso Lounge awaiting build tasks' });
        this.store.updateAgent('qa-verifier', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Ready in Lounge for Wave 3 verification' });
        this.store.postBoardMessage({ from: 'pm', to: 'po', text: '@po Wave 1 kickoff in War Room — PRD goals locked!' });
      },
      () => {
        this.store.postBoardMessage({ from: 'po', to: 'architect', text: '@architect Stories S1–S8 synced to War Room whiteboard. Clear to start engineering!' });
        this.store.updateAgent('pm', { status: 'waiting', targetZone: 'lounge', currentActivity: 'PRD approved — relaxing in Lounge (zero tokens)' });
        this.store.updateAgent('po', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Backlog synced — enjoying an espresso' });
        this.store.updateAgent('architect', {
          status: 'working', targetZone: 'desk', activeFile: 'server/state-store.mjs', screenType: 'code',
          currentActivity: 'Locking event-sourced state schema for devs', incrementStep: 1,
          screenLines: [
            'export class CompanyStateStore extends EventEmitter {',
            '  syncPlan(patch) { /* updates War Room canvas */ }',
            '  queueDirective(agentId, text) { /* real inbox */ }',
            '  pollDirectives(agentId) { /* MCP pickup */ }',
            '}',
          ],
        });
        this.store.updateAgent('designer', {
          status: 'working', targetZone: 'desk', activeFile: 'public/styles.css', screenType: 'design',
          currentActivity: 'Tuning daylight, golden-hour & night crunch lighting tokens', incrementStep: 1,
        });
        this.store.syncPlan({
          phase: 'Wave 2: Parallel Department Execution',
          stories: this.store.state.plan.stories.map((s) =>
            ['S1', 'S2'].includes(s.id) ? { ...s, status: 'done' } :
            ['S3', 'S4'].includes(s.id) ? { ...s, status: 'in_progress' } : s
          ),
        });
      },
      () => {
        this.store.postBoardMessage({ from: 'architect', to: 'frontend-dev', text: '@frontend-dev Contracts live — go ahead on A* choreography & monitor textures!' });
        this.store.postBoardMessage({ from: 'architect', to: 'backend-dev', text: '@backend-dev MCP bridge & WebSocket broadcaster cleared for build!' });
        this.store.updateAgent('frontend-dev', {
          status: 'working', targetZone: 'desk', activeFile: 'public/js/scene-builder.js', screenType: 'diff',
          currentActivity: 'Shipping dual live monitors & spinning ceiling fans', incrementStep: 1,
          screenLines: [
            '@@ -214,3 +214,6 @@ updateLighting(mood) {',
            '-  deskLamp.intensity = 0;',
            '+  const lampOn = mood !== "day";',
            '+  deskLamp.intensity = mood === "night" ? 3.2 : 1.4;',
            '+  skyMat.color.set(SKY_COLORS[mood]);',
          ],
        });
        this.store.updateAgent('backend-dev', {
          status: 'working', targetZone: 'desk', activeFile: 'server/office-server.mjs', screenType: 'code',
          currentActivity: 'Implementing RFC-6455 WebSocket upgrade & /api/agents/:id/chat', incrementStep: 1,
          screenLines: [
            'const accept = createHash("sha1")',
            '  .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")',
            '  .digest("base64");',
            'socket.write("HTTP/1.1 101 Switching Protocols\\r\\n...");',
          ],
        });
        this.store.updateAgent('worker', {
          status: 'working', targetZone: 'desk', activeFile: 'install.ps1', screenType: 'terminal',
          currentActivity: 'Testing Windows & Ubuntu one-command plugin installers', incrementStep: 1,
          screenLines: [
            '$ HOME=/tmp/test-home ./install.sh',
            '[install] Copied plugin -> ~/.gemini/config/plugins/company',
            '[install] Enabled "company" in config.json',
            '[install] Ready! Run /company in Antigravity.',
          ],
        });
        // Demonstrate elastic overflow hot-desk lighting up!
        this.store.updateAgent('dev-3', {
          status: 'working', targetZone: 'desk', name: 'Alex (Dev-3)', title: 'Elastic Swarm Developer',
          activeFile: 'public/js/audio-engine.js', screenType: 'code',
          currentActivity: 'Synthesizing mechanical keyboard clicks & office chimes', incrementStep: 1,
          screenLines: [
            'playKeyClick() {',
            '  const osc = this.ctx.createOscillator();',
            '  osc.frequency.value = 1400 + Math.random() * 500;',
            '  // soft damped click envelope',
            '}',
          ],
        });
        this.store.syncPlan({
          stories: this.store.state.plan.stories.map((s) =>
            ['S5', 'S6', 'S7'].includes(s.id) ? { ...s, status: 'in_progress' } : s
          ),
        });
      },
      () => {
        this.store.postBoardMessage({ from: 'frontend-dev', to: 'qa-verifier', text: '@qa-verifier 3D office scene, lighting & 1-on-1 drawer ready for verification!' });
        this.store.postBoardMessage({ from: 'backend-dev', to: 'qa-verifier', text: '@qa-verifier MCP + hooks + chat tests are green locally. Over to you!' });
        this.store.updateAgent('qa-verifier', {
          status: 'working', targetZone: 'desk', activeFile: 'tests/plugin.test.mjs', screenType: 'qa',
          currentActivity: 'Running automated MCP, hook & WebGL acceptance checks', incrementStep: 1,
          screenLines: [
            'QA LAB — Automated Verification Suite',
            '[PASS] Manifest & SKILL.md frontmatter',
            '[PASS] Hook stdout === "{}" strict protojson',
            '[PASS] 9 GLB models x 7 NLA clips valid',
            '[PASS] 1-on-1 instant Q&A < 150ms',
            '[PASS] Real directive poll -> reply loop',
          ],
        });
        this.store.syncPlan({
          phase: 'Wave 3: QA Lab Verification & Server Checks',
          stories: this.store.state.plan.stories.map((s) =>
            ['S3', 'S4', 'S5', 'S6', 'S7'].includes(s.id) ? { ...s, status: 'qa' } :
            s.id === 'S8' ? { ...s, status: 'in_progress' } : s
          ),
        });
      },
      () => {
        this.store.postBoardMessage({ from: 'qa-verifier', to: 'pm', text: '@pm All 8 Sprint 01 stories passed verification! Server rack emerald green.' });
        this.store.syncPlan({
          phase: 'Sprint 01 Complete — All Checks Green',
          stories: this.store.state.plan.stories.map((s) => ({ ...s, status: 'done' })),
        });
        this.store.updateAgent('dev-3', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Elastic slice shipped — resting in Lounge' });
        this.store.updateAgent('frontend-dev', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Shipped — grabbing an espresso' });
        this.store.updateAgent('backend-dev', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Shipped — zero token standby' });
        this.store.updateAgent('worker', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Installers verified — taking a break' });
        this.store.updateAgent('qa-verifier', { status: 'working', targetZone: 'war_room', currentActivity: 'Presenting green QA sign-off in War Room' });
        this.store.updateAgent('pm', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Reviewing completed Sprint 01 metrics' });
      },
    ];
  }

  start(intervalMs = 7500) {
    this.stop();
    this.store.setMode('demo');
    this.stepIdx = 0;
    const steps = this.getSteps();
    steps[this.stepIdx++]();
    this.timer = setInterval(() => {
      if (this.store.state.mode === 'live') {
        this.stop();
        return;
      }
      if (this.stepIdx >= steps.length) {
        this.stepIdx = 0;
      }
      steps[this.stepIdx++]();
    }, intervalMs);
    this.timer.unref?.();
    return { running: true, step: 1, totalSteps: steps.length };
  }

  stepOnce() {
    const steps = this.getSteps();
    const fn = steps[this.stepIdx % steps.length];
    this.stepIdx = (this.stepIdx + 1) % steps.length;
    fn();
    return { step: this.stepIdx === 0 ? steps.length : this.stepIdx, totalSteps: steps.length };
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    return { running: false };
  }
}
