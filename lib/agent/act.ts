import type { Page } from "playwright";
import { isAllowedUrl, isDestructiveLabel, looksSensitive } from "./safety";
import type { Decision, ElementInfo, Persona } from "./types";

export interface ActionOutcome {
  ok: boolean;
  /** Plain-language result fed back to the model on the next step. */
  result: string;
  target: ElementInfo | null;
  blocked?: boolean;
}

const ACTION_TIMEOUT = 4000;
const SCROLL_PX = 650;

async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("domcontentloaded", { timeout: 6000 }).catch(() => undefined);
  await page.waitForTimeout(450);
}

function locate(page: Page, id: number) {
  return page.locator(`[data-haunt-id="${id}"]`).first();
}

function findTarget(decision: Decision, elements: readonly ElementInfo[]): ElementInfo | null {
  if (decision.elementId < 0) return null;
  return elements.find((e) => e.id === decision.elementId) ?? null;
}

async function pointerAction(page: Page, d: Decision, target: ElementInfo | null): Promise<ActionOutcome> {
  if (d.action === "click") {
    if (!target) return { ok: false, result: `There is no element ${d.elementId} on screen.`, target };
    await locate(page, target.id).click({ timeout: ACTION_TIMEOUT });
    return { ok: true, result: `Clicked "${target.name || target.role}".`, target };
  }
  if (!target) return { ok: false, result: "Typing needs a text field id.", target };
  const field = locate(page, target.id);
  await field.click({ timeout: ACTION_TIMEOUT });
  await field.fill(d.text, { timeout: ACTION_TIMEOUT });
  return { ok: true, result: `Typed into "${target.name || target.role}".`, target };
}

async function keyboardAction(page: Page, d: Decision): Promise<ActionOutcome> {
  const keys: Record<string, string> = { tab: "Tab", shift_tab: "Shift+Tab", enter: "Enter", space: "Space" };
  if (d.action === "type") {
    await page.keyboard.type(d.text, { delay: 15 });
    return { ok: true, result: "Typed into the focused field.", target: null };
  }
  await page.keyboard.press(keys[d.action]);
  return { ok: true, result: `Pressed ${keys[d.action]}.`, target: null };
}

/** Refuses actions that could spend money, delete data, or leak real-looking data. */
async function guard(page: Page, d: Decision, target: ElementInfo | null): Promise<ActionOutcome | null> {
  if (d.action === "type" && looksSensitive(d.text)) {
    return { ok: false, blocked: true, result: "Blocked: that text looks like a card or ID number. Use the dummy identity.", target };
  }
  let label = target?.name ?? "";
  if (d.action === "enter" || d.action === "space") {
    label = await page
      .evaluate("(document.activeElement && (document.activeElement.innerText || document.activeElement.getAttribute('aria-label') || '')) || ''")
      .then(String)
      .catch(() => "");
  }
  const activates = ["click", "enter", "space"].includes(d.action);
  if (activates && label && isDestructiveLabel(label)) {
    return { ok: false, blocked: true, result: `Blocked: "${label.slice(0, 40)}" could spend money or delete data. Ghosts never press it.`, target };
  }
  return null;
}

export async function act(
  page: Page,
  persona: Persona,
  decision: Decision,
  elements: readonly ElementInfo[],
  allowedOrigins: readonly string[],
): Promise<ActionOutcome> {
  const target = findTarget(decision, elements);
  const refused = await guard(page, decision, target);
  if (refused) return refused;

  try {
    switch (decision.action) {
      case "scroll_down":
      case "scroll_up":
        await page.mouse.wheel(0, decision.action === "scroll_down" ? SCROLL_PX : -SCROLL_PX);
        await page.waitForTimeout(350);
        return { ok: true, result: `Scrolled ${decision.action === "scroll_down" ? "down" : "up"}.`, target: null };
      case "back":
        await page.goBack({ timeout: 6000 }).catch(() => undefined);
        await settle(page);
        return { ok: true, result: "Went back.", target: null };
      case "wait":
        await page.waitForTimeout(1200);
        return { ok: true, result: "Waited a moment.", target: null };
      case "done":
      case "give_up":
        return { ok: true, result: decision.action === "done" ? "Declared the goal done." : "Gave up.", target: null };
      default: {
        const outcome =
          persona.inputMode === "keyboard" && decision.action !== "click"
            ? await keyboardAction(page, decision)
            : await pointerAction(page, decision, target);
        await settle(page);
        if (!isAllowedUrl(page.url(), allowedOrigins)) {
          await page.goBack({ timeout: 6000 }).catch(() => undefined);
          return { ok: false, blocked: true, result: "That led off the allowed site, so the ghost was pulled back.", target };
        }
        return outcome;
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message.split("\n")[0] : String(err);
    return { ok: false, result: `It did not work: ${message.slice(0, 160)}`, target };
  }
}

export function isActionAllowed(persona: Persona, action: string): boolean {
  if (persona.inputMode === "keyboard") return action !== "click";
  return !["tab", "shift_tab", "enter", "space"].includes(action);
}
