import { DUMMY_IDENTITY } from "./personas";
import { isDestructiveLabel } from "./safety";
import type { Decision, ElementInfo, Observation, Persona, StepRecord } from "./types";

/**
 * Scripted, deterministic ghost used when MOCK=1 or no API key is set. It is not
 * clever, but it follows the goal's words, fills forms with the dummy identity,
 * and notices the classic problems (unreachable fake buttons, invisible focus,
 * tiny targets) so the whole pipeline can be demoed with zero model calls.
 */

const SUCCESS = /\b(thank(s| you)|success|welcome aboard|you'?re in|subscribed|confirmed|all set|order received|account created)\b/i;
const STOP_WORDS = new Set(["the", "a", "an", "and", "or", "to", "for", "of", "on", "in", "with", "find", "get", "go", "my", "your", "then", "page", "it"]);

function words(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function score(el: ElementInfo, goalWords: readonly string[]): number {
  const name = el.name.toLowerCase();
  let s = goalWords.reduce((acc, w) => acc + (name.includes(w) ? 3 : 0), 0);
  if (/sign ?up|get started|join|subscribe|continue|next|submit|create/i.test(el.name)) s += 2;
  if (el.role === "button") s += 1;
  return s;
}

function fillValue(el: ElementInfo): string {
  const n = `${el.name} ${el.type ?? ""}`.toLowerCase();
  if (n.includes("mail")) return DUMMY_IDENTITY.email;
  if (n.includes("pass")) return DUMMY_IDENTITY.password;
  if (n.includes("phone") || n.includes("tel")) return DUMMY_IDENTITY.phone;
  if (n.includes("company")) return DUMMY_IDENTITY.company;
  if (n.includes("first")) return DUMMY_IDENTITY.firstName;
  if (n.includes("last")) return DUMMY_IDENTITY.lastName;
  if (n.includes("zip") || n.includes("postal")) return DUMMY_IDENTITY.zip;
  if (n.includes("search")) return "ghost";
  return DUMMY_IDENTITY.name;
}

const isField = (e: ElementInfo) => (e.tag === "input" && !["checkbox", "radio", "submit", "button"].includes(e.type ?? "")) || e.tag === "textarea";

function decision(partial: Partial<Decision> & Pick<Decision, "thought" | "action">): Decision {
  return { elementId: -1, text: "", frustrationDelta: 2, issueTitle: "", issueSeverity: "low", issueDetail: "", ...partial };
}

interface MockContext {
  persona: Persona;
  goal: string;
  obs: Observation;
  step: number;
  maxSteps: number;
  history: readonly StepRecord[];
}

function pointerStep(ctx: MockContext, goalWords: readonly string[]): Decision {
  const { obs, history, persona } = ctx;
  const tried = new Set(history.filter((h) => h.target).map((h) => `${h.url}|${h.target}`));
  const emptyField = obs.elements.find((e) => isField(e) && !e.value && !e.disabled && !tried.has(`${obs.url}|${e.name || e.role}`));
  if (emptyField) {
    return decision({
      thought: persona.id === "impatient" ? "Ugh, a form. Fine, fast." : `There's a field for "${emptyField.name || "something"}". I'll fill it in.`,
      action: "type",
      elementId: emptyField.id,
      text: fillValue(emptyField),
      frustrationDelta: persona.id === "impatient" ? 6 : 1,
    });
  }
  const options = obs.elements
    .filter((e) => !e.disabled && !isField(e) && !isDestructiveLabel(e.name) && !tried.has(`${obs.url}|${e.name || e.role}`))
    .map((e) => ({ e, s: score(e, goalWords) }))
    .sort((a, b) => b.s - a.s);
  const best = options[0];
  if (best && best.s > 0) {
    const tiny = best.e.box.w < 24 || best.e.box.h < 24;
    return decision({
      thought: `"${best.e.name || best.e.role}" looks like the way forward.`,
      action: "click",
      elementId: best.e.id,
      frustrationDelta: tiny ? 8 : 0,
      ...(tiny
        ? { issueTitle: `Tiny tap target: "${best.e.name || best.e.role}"`, issueSeverity: "medium" as const, issueDetail: `It is only ${best.e.box.w}×${best.e.box.h}px; hard to hit on a phone or with a shaky hand.` }
        : {}),
    });
  }
  if (obs.scroll.y < obs.scroll.max - 10) {
    return decision({ thought: "Nothing here matches what I want. Scrolling.", action: "scroll_down", frustrationDelta: persona.id === "impatient" ? 10 : 4 });
  }
  return decision({
    thought: "I've looked everywhere on this page and can't see how to do it.",
    action: "give_up",
    frustrationDelta: 20,
    issueTitle: "No visible path to the goal",
    issueSeverity: "high",
    issueDetail: `After scrolling the whole page, nothing obviously led toward: "${ctx.goal}".`,
  });
}

function keyboardStep(ctx: MockContext, goalWords: readonly string[]): Decision {
  const { obs, history } = ctx;
  const focusedEl = obs.focused?.id ? obs.elements.find((e) => e.id === obs.focused?.id) : undefined;
  const recentTabs = history.slice(-12).filter((h) => h.action === "tab").length;
  const unreachable = obs.elements.find((e) => e.fake && !e.focusable && score(e, goalWords) > 2);

  if (obs.focused && !obs.focused.visibleRing && !history.some((h) => h.result.includes("focus ring"))) {
    return decision({
      thought: "I pressed Tab and… where am I? I can't see what's focused.",
      action: "tab",
      frustrationDelta: 12,
      issueTitle: "Focus ring is invisible",
      issueSeverity: "high",
      issueDetail: `Focus is on "${obs.focused.name}" but there is no visible outline, so keyboard users lose their place.`,
    });
  }
  if (focusedEl && isField(focusedEl) && !focusedEl.value) {
    return decision({ thought: `Focus is on "${focusedEl.name}". Typing.`, action: "type", text: fillValue(focusedEl), frustrationDelta: 0 });
  }
  if (focusedEl && score(focusedEl, goalWords) > 2 && !isDestructiveLabel(focusedEl.name)) {
    return decision({ thought: `"${focusedEl.name}" is focused. Enter.`, action: "enter", frustrationDelta: -4 });
  }
  if (recentTabs >= 10 && unreachable) {
    return decision({
      thought: `I can see "${unreachable.name}" but Tab never lands on it. I'm stuck.`,
      action: "give_up",
      frustrationDelta: 30,
      issueTitle: `"${unreachable.name}" can't be reached by keyboard`,
      issueSeverity: "critical",
      issueDetail: "It looks like a button but is a non-focusable element with a click handler. Keyboard and screen-reader users cannot activate it.",
    });
  }
  return decision({ thought: "Tabbing to the next thing.", action: "tab", frustrationDelta: recentTabs > 6 ? 5 : 1 });
}

export function mockDecide(ctx: MockContext): Decision {
  if (SUCCESS.test(ctx.obs.text) && ctx.step > 1) {
    return decision({ thought: "That's it, the page confirms it worked.", action: "done", frustrationDelta: -15 });
  }
  const goalWords = words(ctx.goal);
  return ctx.persona.inputMode === "keyboard" ? keyboardStep(ctx, goalWords) : pointerStep(ctx, goalWords);
}
