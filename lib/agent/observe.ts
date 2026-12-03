import type { Page } from "playwright";
import type { ElementInfo, Observation } from "./types";

const MAX_ELEMENTS = 60;
const MAX_TEXT = 1800;

/**
 * Runs inside the page. Kept as a plain string so bundlers (tsx/esbuild) cannot
 * inject helper calls that do not exist in the browser.
 * Tags every candidate with data-haunt-id and returns a compact description.
 */
const COLLECT_SCRIPT = `(() => {
  const MAX = ${MAX_ELEMENTS};
  document.querySelectorAll('[data-haunt-id]').forEach((el) => el.removeAttribute('data-haunt-id'));
  const native = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[contenteditable=true]';
  const aria = '[role=button],[role=link],[role=checkbox],[role=radio],[role=tab],[role=menuitem],[role=switch],[role=option],[onclick],[tabindex]:not([tabindex="-1"])';
  const seen = new Set();
  const candidates = [];
  document.querySelectorAll(native + ',' + aria).forEach((el) => { if (!seen.has(el)) { seen.add(el); candidates.push(el); } });
  // Fake buttons: leaf-ish elements styled as clickable but not semantic.
  document.querySelectorAll('div,span,li,p,img').forEach((el) => {
    if (seen.has(el) || candidates.length > 400) return;
    const cs = getComputedStyle(el);
    if (cs.cursor === 'pointer' && el.children.length <= 2 && (el.textContent || '').trim().length < 60) {
      seen.add(el); candidates.push(el);
    }
  });
  const vw = innerWidth, vh = innerHeight;
  const nameOf = (el) => {
    const label = el.getAttribute('aria-label') || el.getAttribute('title') || '';
    if (label) return label;
    if (el.id) { const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]'); if (l) return l.textContent || ''; }
    const wrap = el.closest('label'); if (wrap && wrap !== el) return wrap.textContent || '';
    const t = (el.innerText || el.textContent || '').trim();
    if (t) return t;
    return el.getAttribute('placeholder') || el.getAttribute('alt') || el.getAttribute('name') || (el.querySelector('img') && el.querySelector('img').getAttribute('alt')) || '';
  };
  const out = [];
  let id = 0;
  for (const el of candidates) {
    if (out.length >= MAX) break;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    if (r.bottom < -vh * 0.5 || r.top > vh * 1.6 || r.right < 0 || r.left > vw) continue;
    const tag = el.tagName.toLowerCase();
    const isNative = el.matches(native) || el.hasAttribute('role');
    id += 1;
    el.setAttribute('data-haunt-id', String(id));
    out.push({
      id, tag,
      role: el.getAttribute('role') || (tag === 'a' ? 'link' : tag === 'button' ? 'button' : tag === 'input' ? (el.type || 'textbox') : tag),
      name: nameOf(el).replace(/\\s+/g, ' ').trim().slice(0, 80),
      type: el.getAttribute('type') || undefined,
      href: tag === 'a' ? (el.getAttribute('href') || undefined) : undefined,
      value: ('value' in el && typeof el.value === 'string' && el.type !== 'password') ? el.value.slice(0, 40) : undefined,
      disabled: Boolean(el.disabled) || el.getAttribute('aria-disabled') === 'true',
      checked: (el.type === 'checkbox' || el.type === 'radio') ? Boolean(el.checked) : (el.getAttribute('aria-checked') === 'true' ? true : undefined),
      fake: !isNative,
      focusable: el.tabIndex >= 0 && !el.disabled,
      box: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    });
  }
  const a = document.activeElement;
  let focused = null;
  // nextjs-portal is the Next.js dev overlay, not part of the page under test.
  if (a && a !== document.body && a.tagName !== 'NEXTJS-PORTAL') {
    const fs = getComputedStyle(a);
    const ring = (fs.outlineStyle !== 'none' && parseFloat(fs.outlineWidth) > 0) || (fs.boxShadow && fs.boxShadow !== 'none');
    const hid = a.getAttribute('data-haunt-id');
    focused = { id: hid ? Number(hid) : null, name: nameOf(a).replace(/\\s+/g, ' ').trim().slice(0, 80), visibleRing: Boolean(ring) };
  }
  const text = (document.body ? document.body.innerText : '').replace(/\\n{3,}/g, '\\n\\n').slice(0, ${MAX_TEXT});
  const max = Math.max(0, document.documentElement.scrollHeight - vh);
  return { title: document.title, text, elements: out, focused, scroll: { y: Math.round(scrollY), max: Math.round(max) } };
})()`;

interface Collected {
  title: string;
  text: string;
  elements: ElementInfo[];
  focused: Observation["focused"];
  scroll: Observation["scroll"];
}

export async function observe(page: Page): Promise<Observation> {
  const collected = (await page.evaluate(COLLECT_SCRIPT)) as Collected;
  const screenshot = await page.screenshot({ type: "jpeg", quality: 60, animations: "disabled" });
  return { url: page.url(), ...collected, screenshot };
}

/** Compact one-line-per-element list for prompts. */
export function describeElements(elements: readonly ElementInfo[]): string {
  if (!elements.length) return "(no interactive elements visible)";
  return elements
    .map((e) => {
      const bits = [`[${e.id}]`, e.role, e.name ? `"${e.name}"` : "(no label)"];
      if (e.type && e.role !== e.type) bits.push(`type=${e.type}`);
      if (e.value) bits.push(`value="${e.value}"`);
      if (e.checked !== undefined) bits.push(e.checked ? "checked" : "unchecked");
      if (e.disabled) bits.push("disabled");
      if (!e.focusable) bits.push("not-focusable");
      bits.push(`${e.box.w}x${e.box.h}px`);
      return bits.join(" ");
    })
    .join("\n");
}
