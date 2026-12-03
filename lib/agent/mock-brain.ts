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

const CTA = /sign ?up|get (started|the)|join|subscribe|continue|next|submit|create|start/i;

/** Goal-word overlap, tolerant of compounds ("newsletter" ~ "letter"). */
function score(el: ElementInfo, goalWords: readonly string[]): number {
  const nameWords = words(el.name);
  const hits = goalWords.filter((w) => nameWords.some((n) => n === w || (n.length >= 4 && w.includes(n)) || (w.length >= 4 && n.includes(w))));
  let s = hits.length * 3;
  if (CTA.test(el.name)) s += 3;
  if (el.role === "button" || el.fake) s += 1;
  return s;
}

/** Links that point at the page we're already on (logos, "#" anchors) never move a ghost forward. */
function pointsHere(el: ElementInfo, url: string): boolean {
  if (!el.href) return false;
  if (el.href.startsWith("#")) return true;
  try {
    const target = new URL(el.href, url);
    const here = new URL(url);
    return target.pathname === here.pathname && (target.hash !== "" || target.search === here.search);
  } catch {
    return false;
  }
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

const VAGUE_ERROR = /something went wrong|went wrong|an error occurred|oops|try again/i;
const MAX_TRIES_PER_TARGET = 2;

function pointerStep(ctx: MockContext, goalWords: readonly string[]): Decision {
  const { obs, history, persona } = ctx;
  const counts = new Map<string, number>();
  for (const h of history) if (h.target) counts.set(`${h.url}|${h.target}`, (counts.get(`${h.url}|${h.target}`) ?? 0) + 1);
  const key = (e: ElementInfo) => `${obs.url}|${e.name || e.role}`;
  const tried = { has: (k: string) => (counts.get(k) ?? 0) >= MAX_TRIES_PER_TARGET };
  const touched = (e: ElementInfo) => counts.has(key(e));

  const last = history.at(-1);
  const submitBounced = last?.action === "click" && last.url === obs.url;
  const box = obs.elements.find((e) => (e.type === "checkbox" || e.role === "checkbox") && e.checked !== true && !touched(e));
  if (submitBounced && box) {
    const tiny = box.box.w < 24 || box.box.h < 24;
    if (!VAGUE_ERROR.test(obs.text)) {
      return decision({ thought: "Ah, it wants the box ticked. Fine.", action: "click", elementId: box.id, frustrationDelta: 3 });
    }
    return decision({
      thought: "It just says something went wrong. Which thing? Maybe this little checkbox?",
      action: "click",
      elementId: box.id,
      frustrationDelta: 14,
      issueTitle: "Error message doesn't say what's wrong",
      issueSeverity: "high",
      issueDetail: `Submitting showed a generic error with no hint that "${box.name || "a checkbox"}" was required${tiny ? `, and the checkbox is only ${box.box.w}×${box.box.h}px` : ""}.`,
    });
  }
  const emptyField = obs.elements.find((e) => isField(e) && !e.value && !e.disabled && !touched(e));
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
    .filter((e) => !e.disabled && !isField(e) && !isDestructiveLabel(e.name) && !pointsHere(e, obs.url) && !tried.has(key(e)))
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

  if (obs.focused && !obs.focused.visibleRing && !history.some((h) => h.thought.includes("where am I"))) {
    return decision({
      thought: "I pressed Tab and… where am I? I can't see what's focused.",
      action: "tab",
      frustrationDelta: 12,
      issueTitle: "Focus ring is invisible",
      issueSeverity: "high",
      issueDetail: `Focus is on "${obs.focused.name}" but there is no visible outline, so keyboard users lose their place.`,
    });
  }
  if (focusedEl && focusedEl.checked === false && history.at(-1)?.action !== "space") {
    return decision({ thought: `"${focusedEl.name}" is unticked. Space.`, action: "space", frustrationDelta: 0 });
  }
  if (focusedEl && isField(focusedEl) && !focusedEl.value) {
    return decision({ thought: `Focus is on "${focusedEl.name}". Typing.`, action: "type", text: fillValue(focusedEl), frustrationDelta: 0 });
  }
  const justPressed = history.at(-1)?.action === "enter";
  if (focusedEl && !justPressed && score(focusedEl, goalWords) > 2 && !pointsHere(focusedEl, obs.url) && !isDestructiveLabel(focusedEl.name)) {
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
