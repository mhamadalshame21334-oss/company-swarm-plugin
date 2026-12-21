// Dual-Mode 1-on-1 Private Desk Chat Responder:
// 1) Instant (<150ms) grounded first-person telemetry reply from live agent state.
// 2) Actionable directives automatically queue into pendingDirectives for real Antigravity swarm agents.

const ACTION_VERBS =
  /\b(add|fix|change|update|refactor|build|create|implement|remove|delete|move|switch|prioritize|write|test|run|deploy|push|commit|rename|optimize|patch|investigate|debug|install|review|summon|call|go to)\b/i;

function isStatusQuestion(text) {
  const t = text.trim();
  if (t.endsWith('?') && !/\b(can you|could you|please)\s+(add|fix|change|update|refactor|build|create|implement|remove|move|run)/i.test(t)) {
    return true;
  }
  return /\b(what are you|status|progress|doing|working on|blocker|blocked|diff|screen|file|criteria|story|stories|plan|why|how|who|tell me|show me|explain)\b/i.test(t);
}

export function isActionableDirective(text, forceDirective = false) {
  if (forceDirective) return true;
  const t = String(text || '').trim();
  if (!t) return false;
  if (isStatusQuestion(t) && !/\b(please|can you|could you)\s+(add|fix|change|refactor|build|create|implement|run|test)\b/i.test(t)) {
    return false;
  }
  return ACTION_VERBS.test(t);
}

function formatStories(stories = []) {
  if (!stories.length) return 'no specific story cards assigned yet';
  return stories
    .slice(0, 3)
    .map((s) => `${s.id} "${s.title}" [${s.status.replace('_', ' ')}]`)
    .join('; ');
}

export function buildInstantReply(agent, storeState, userMessage, directiveQueued) {
  const lower = userMessage.toLowerCase();
  const assignedStories = (storeState.plan?.stories || []).filter((s) => s.owner === agent.id);
  const recent = (agent.recentEvents || []).slice(0, 3);
  const screenPreview = (agent.screenLines || []).slice(0, 4).join(' | ');
  const recentMentions = (storeState.boardMessages || [])
    .filter((m) => m.from === agent.id || m.to === agent.id)
    .slice(0, 2);

  if (directiveQueued) {
    return `Got it! I'm on it as **${agent.name} (${agent.title})**. I've queued "${userMessage.trim()}" directly into my Antigravity swarm inbox (ID \`${directiveQueued.id}\`). In the meantime, my current focus is **${agent.currentActivity}** on \`${agent.activeFile}\`. I'll post a verified update right back here as soon as my real swarm turn picks it up!`;
  }

  if (/\b(block|stuck|error|issue|problem|fail)\b/i.test(lower)) {
    if (agent.status === 'error') {
      return `Yep, I hit a snag while working on \`${agent.activeFile}\`: **${agent.currentActivity}**. Check my Live Screen tab for the exact error lines — send me a directive if you'd like me to take a different approach!`;
    }
    if (agent.status === 'waiting') {
      return `No blockers at all! I'm relaxing in the Espresso Lounge right now (zero token cost) while waiting for the next \`@${agent.id}\` handoff. My last completed item was: **${agent.currentActivity}**.`;
    }
    return `No blockers on my end! Everything in \`${agent.activeFile}\` is flowing smoothly. I've completed ${agent.stepsCount} step(s) so far (${formatStories(assignedStories)}).`;
  }

  if (/\b(usage|token|cost|spend|price|budget|billing)\b/i.test(lower)) {
    const u = agent.usage || {};
    return `Here's my live usage ledger on **${agent.llmModel}**: **${(u.totalTokens || 0).toLocaleString()}** total tokens (${(u.inputTokens || 0).toLocaleString()} in / ${(u.outputTokens || 0).toLocaleString()} out / ${(u.cacheReadTokens || 0).toLocaleString()} cached), **${u.toolCalls || 0}** tool calls, **$${(u.estimatedCostUsd || 0).toFixed(4)}** estimated cost, and **${u.idleZeroTokenSeconds || 0}s** spent idling at zero tokens!`;
  }

  if (/\b(diff|code|screen|terminal|file|show)\b/i.test(lower)) {
    return `My ${agent.screenType.toUpperCase()} monitor is currently showing \`${agent.screenTitle}\`. Top lines: \`${screenPreview || 'Ready for input'}\`. You can flip to the **Live Screen** tab right here to inspect the full view!`;
  }

  if (/\b(story|stories|criteria|acceptance|plan|backlog|kanban)\b/i.test(lower)) {
    const criteria = assignedStories[0]?.acceptance?.join('; ');
    return `For the current phase (**${storeState.project?.phase || 'Active Sprint'}**), I own: ${formatStories(assignedStories)}.${criteria ? ` Key acceptance checks: ${criteria}.` : ''}`;
  }

  if (/\b(team|handoff|board|mention|talking)\b/i.test(lower)) {
    if (!recentMentions.length) {
      return `I haven't swapped any \`@mentions\` on the board in the last few minutes, so I'm heads-down on **${agent.currentActivity}**.`;
    }
    const summary = recentMentions.map((m) => `\`@${m.from}\`: "${m.text}"`).join(' • ');
    return `Here's my latest swarm board traffic: ${summary}.`;
  }

  const lastLog = recent[0]?.text ? ` Most recently: ${recent[0].text}.` : '';
  const coName = storeState.companies?.[agent.companyId]?.name || 'Main Product HQ';
  const zoneLabel =
    agent.targetZone === 'war_room'
      ? `in the ${coName} War Room`
      : agent.targetZone === 'lounge'
        ? `in the ${coName} Lounge (idle / zero token cost)`
        : `at my desk inside **${coName}**`;

  return `Hey! I'm **${agent.name}** (${agent.title}), currently ${zoneLabel}. Right now I'm **${agent.currentActivity}** inside \`${agent.activeFile}\` (${agent.stepsCount} steps logged, running on ${agent.llmModel}).${lastLog} Ask about my diff, criteria, or token usage — or toggle **"Send as Live Swarm Task"** to assign me new work directly!`;
}

export async function optionalGeminiEnhance(agent, storeState, userMessage, fallbackReply) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || process.env.COMPANY_DISABLE_GEMINI_CHAT === '1') {
    return fallbackReply;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1600);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const prompt = [
      `You are ${agent.name}, ${agent.title} (${agent.voiceTone}) inside a live 3D pixel-art software company office.`,
      `Current status: ${agent.status} | Activity: ${agent.currentActivity} | File: ${agent.activeFile}.`,
      `Screen lines:\n${(agent.screenLines || []).slice(0, 8).join('\n')}`,
      `User asks you 1-on-1: "${userMessage}"`,
      `Reply warmly in first person in 2-3 concise sentences grounded ONLY in the telemetry above. Do not invent unseen code.`,
    ].join('\n');
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      signal: controller.signal,
    });
    if (!res.ok) return fallbackReply;
    const json = await res.json();
    const candidate = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    return candidate ? candidate.trim() : fallbackReply;
  } catch {
    return fallbackReply;
  } finally {
    clearTimeout(timer);
  }
}

export async function handleAgentChat(store, agentId, { message, forceDirective = false } = {}) {
  const start = Date.now();
  const agent = store.ensureAgent(agentId);
  const text = String(message || '').trim();
  if (!text) {
    throw new Error('Message cannot be empty');
  }

  const actionable = isActionableDirective(text, Boolean(forceDirective));
  const directive = actionable ? store.queueDirective(agent.id, text) : null;

  const userMsg = store.appendChatMessage(agent.id, {
    sender: 'user',
    text,
    deliveryStatus: directive ? 'queued' : 'instant',
    directiveId: directive ? directive.id : null,
  });

  const baseReply = buildInstantReply(agent, store.state, text, directive);
  const replyText = actionable ? baseReply : await optionalGeminiEnhance(agent, store.state, text, baseReply);

  const agentMsg = store.appendChatMessage(agent.id, {
    sender: 'agent',
    text: replyText,
    deliveryStatus: directive ? 'queued' : 'instant',
    directiveId: directive ? directive.id : null,
  });

  // Trigger brief WaveTalk greeting reaction in 3D office
  store.emitEvent('agent:wave', { agentId: agent.id });

  return {
    agentId: agent.id,
    userMessage: userMsg,
    agentMessage: agentMsg,
    directive,
    latencyMs: Date.now() - start,
  };
}
