// Cross-building demo sprint choreographer with live usage tracking increments.

export class DemoChoreographer {
  constructor(store) {
    this.store = store;
    this.timer = null;
    this.stepIdx = 0;
  }

  getSteps() {
    return [
      () => {
        this.store.syncPlan({ phase: 'Wave 1: War Room Kickoff & Agency Brief' });
        this.store.updateAgent('pm', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Drafting cross-company brief for Atelier Sora', incrementStep: 1 });
        this.store.updateAgent('po', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Syncing Sprint stories & partner criteria', incrementStep: 1 });
        this.store.updateAgent('architect', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Reviewing campus building plots & usage schema', incrementStep: 1 });
        this.store.postBoardMessage({ from: 'pm', to: 'kiki', text: '@kiki Walking across the plaza with the UI/UX design brief for Atelier Sora!' });
      },
      () => {
        this.store.updateAgent('pm', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Tea break (0 tokens) while teams build' });
        this.store.updateAgent('po', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Backlog synced — enjoying matcha' });
        if (this.store.state.agents.kiki) {
          this.store.updateAgent('kiki', { status: 'working', targetZone: 'desk', currentActivity: 'Painting warm terracotta & cream loft styleguide', incrementStep: 1 });
          this.store.postBoardMessage({ from: 'kiki', to: 'designer', text: '@designer Swatches & typography ready from Atelier Sora!' });
        }
        this.store.updateAgent('frontend-dev', { status: 'working', targetZone: 'desk', currentActivity: 'Animating clouds, swaying Ghibli trees & lanterns', incrementStep: 1 });
        this.store.updateAgent('backend-dev', { status: 'working', targetZone: 'desk', currentActivity: 'Tracking per-agent token spend & USD cost', incrementStep: 1 });
        this.store.syncPlan({
          phase: 'Wave 2: Parallel Build & Agency Handoff',
          stories: this.store.state.plan.stories.map((s) => s.id === 'S3' || s.id === 'S4' ? { ...s, status: 'in_progress' } : s),
        });
      },
      () => {
        this.store.updateAgent('qa-verifier', { status: 'working', targetZone: 'desk', currentActivity: 'Auditing all buildings, hire/fire flows & USD totals', incrementStep: 1 });
        if (this.store.state.agents.chihiro) {
          this.store.updateAgent('chihiro', { status: 'working', targetZone: 'desk', currentActivity: 'Delivering drawer spring-easing specs', incrementStep: 1 });
        }
        this.store.postBoardMessage({ from: 'frontend-dev', to: 'qa-verifier', text: '@qa-verifier Multi-building Ghibli campus & Usage Ledger modal ready!' });
        this.store.syncPlan({
          phase: 'Wave 3: QA Verification & Campus Sign-Off',
          stories: this.store.state.plan.stories.map((s) => s.id === 'S5' || s.id === 'S6' ? { ...s, status: 'done' } : s.id === 'S7' ? { ...s, status: 'in_progress' } : s),
        });
      },
      () => {
        this.store.postBoardMessage({ from: 'qa-verifier', to: 'pm', text: '@pm Campus green across Main Product HQ & Atelier Sora! All tests pass.' });
        this.store.syncPlan({
          phase: 'Sprint Complete — All Campus Checks Green',
          stories: this.store.state.plan.stories.map((s) => ({ ...s, status: 'done' })),
        });
        this.store.updateAgent('frontend-dev', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Shipped — resting in Lounge (0 tokens)' });
        this.store.updateAgent('backend-dev', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Shipped — zero token standby' });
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
