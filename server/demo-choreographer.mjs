// Cross-department 4-studio demo sprint choreographer with live usage tracking increments.

export class DemoChoreographer {
  constructor(store) {
    this.store = store;
    this.timer = null;
    this.stepIdx = 0;
  }

  safeUpdate(id, patch) {
    if (this.store.state.agents[id]) {
      this.store.updateAgent(id, patch);
    }
  }

  safePost(from, to, text) {
    const actor = this.store.state.agents[from] ? from : Object.keys(this.store.state.agents)[0];
    if (!actor) return;
    const target = to && this.store.state.agents[to] ? to : undefined;
    this.store.postBoardMessage({ from: actor, to: target, text });
  }

  getSteps() {
    return [
      () => {
        this.store.syncPlan({ phase: 'Wave 1: War Room Kickoff (Shared PM & PO)' });
        this.safeUpdate('pm', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Aligning Software, UI/UX, Game & Video roadmaps', incrementStep: 1 });
        this.safeUpdate('po', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Syncing cross-department Sprint stories & criteria', incrementStep: 1 });
        this.safeUpdate('architect', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Locking 12-tool MCP & platform adapter boundaries', incrementStep: 1 });
        this.safePost('pm', 'designer', '@designer Sending shared launch brief to UI/UX Design Studio!');
      },
      () => {
        this.safeUpdate('pm', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Tea break (0 tokens) while studios execute' });
        this.safeUpdate('po', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Backlog synced — enjoying matcha' });
        this.safeUpdate('designer', { status: 'working', targetZone: 'desk', currentActivity: 'Packaging warm Ghibli design tokens & layouts', incrementStep: 1 });
        this.safeUpdate('kiki', { status: 'working', targetZone: 'desk', currentActivity: 'Directing brand palette & launch visuals', incrementStep: 1 });
        this.safeUpdate('game-designer', { status: 'working', targetZone: 'desk', currentActivity: 'Tuning core gameplay loop & level pacing', incrementStep: 1 });
        this.safeUpdate('gameplay-dev', { status: 'working', targetZone: 'desk', currentActivity: 'Wiring physics controller & HUD triggers', incrementStep: 1 });
        this.safeUpdate('frontend-dev', { status: 'working', targetZone: 'desk', currentActivity: 'Rendering 6-plot campus, Smart Staffer & Team modal', incrementStep: 1 });
        this.safeUpdate('backend-dev', { status: 'working', targetZone: 'desk', currentActivity: 'Serving /mcp Streamable HTTP + SSE with Bearer auth', incrementStep: 1 });
        this.safePost('game-designer', 'game-artist', '@game-artist Level blockout ready — time for Ghibli lighting & props!');
        this.store.syncPlan({
          phase: 'Wave 2: Parallel Build Across 4 Departments',
          stories: this.store.state.plan.stories.map((s) => (s.status === 'backlog' && s.id !== 'S7' ? { ...s, status: 'in_progress' } : s)),
        });
      },
      () => {
        this.safeUpdate('video-director', { status: 'working', targetZone: 'desk', currentActivity: 'Reviewing launch trailer script & shot list', incrementStep: 1 });
        this.safeUpdate('vfx-editor', { status: 'working', targetZone: 'desk', currentActivity: 'Cutting trailer motion graphics & color grade', incrementStep: 1 });
        this.safeUpdate('sound-producer', { status: 'working', targetZone: 'desk', currentActivity: 'Mastering cozy acoustic bed & UI SFX stems', incrementStep: 1 });
        this.safeUpdate('qa-verifier', { status: 'working', targetZone: 'desk', currentActivity: 'Testing 12 MCP tools, Remote SSE & .zip releases', incrementStep: 1 });
        this.safePost('vfx-editor', 'sound-producer', '@sound-producer Picture lock sent — ready for final audio mix!');
        this.store.syncPlan({
          phase: 'Wave 3: Trailer Post-Production & QA Audit',
          stories: this.store.state.plan.stories.map((s) => (s.status === 'in_progress' ? { ...s, status: 'qa' } : s)),
        });
      },
      () => {
        this.safePost('qa-verifier', 'pm', '@pm All 4 departments green! Software, UI/UX, Game & Video passed verification.');
        this.store.syncPlan({
          phase: 'Sprint Complete — All 4 Studios Green',
          stories: this.store.state.plan.stories.map((s) => ({ ...s, status: 'done' })),
        });
        this.safeUpdate('frontend-dev', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Shipped — resting in Lounge (0 tokens)' });
        this.safeUpdate('backend-dev', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Shipped — zero token standby' });
        this.safeUpdate('gameplay-dev', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Build tagged — matcha break (0 tokens)' });
      },
    ];
  }

  start(intervalMs = 6500) {
    this.stop();
    this.store.setMode('demo');
    this.stepIdx = 0;
    const steps = this.getSteps();
    steps[this.stepIdx++]();
    this.timer = setInterval(() => {
      if (this.store.state.mode === 'live') { this.stop(); return; }
      if (this.stepIdx >= steps.length) this.stepIdx = 0;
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
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    return { running: false };
  }
}
