// Moving and resizing the minimised chat (the dock). Loaded with chat.ts, so it never costs a page that does not use the chat.
// The geometry is the size plus the distance from the nearest side and the nearest of top and bottom, in px: r or l, b or t,
// w and h. It is kept in localStorage ('chat:dock') and applied as --s-r/-l/-b/-t/-w/-h on <html>, with data-dock-side="left"
// when it keeps to the left (also by the head script in Layout.astro before the first paint). A dock dropped in the left half
// stays at its distance from the left edge when the window is resized, and the page makes room on that side.
// CSS (ChatHost.astro) clamps those values to the window, so nothing here reacts to a window resize. Only a gesture writes them.
import { startDrag } from './drag';

const KEY = 'chat:dock';
const KEYS = ['r', 'l', 'b', 't', 'w', 'h'] as const;
type Key = (typeof KEYS)[number];
type Geo = Partial<Record<Key, number>>;
type Edge = 'n' | 's' | 'w' | 'e' | 'nw' | 'ne' | 'sw' | 'se';

const root = document.documentElement;
// A narrow window (the phone has no dock) and a short window keep the default dock.
const roomy = matchMedia('(min-width: 40.0625rem) and (min-height: 34rem)');
const rem = () => parseFloat(getComputedStyle(root).fontSize) || 16;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

function read(): Geo {
  const geo: Geo = {};
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    for (const key of KEYS) if (typeof saved?.[key] === 'number' && isFinite(saved[key])) geo[key] = saved[key];
  } catch {
    // Storage can be blocked or hold something else: the dock then keeps its default place.
  }
  return geo;
}

function paint(geo: Geo) {
  let custom = false;
  for (const key of KEYS) {
    const value = geo[key];
    if (value === undefined) root.style.removeProperty(`--s-${key}`);
    else {
      root.style.setProperty(`--s-${key}`, `${value}px`);
      custom = true;
    }
  }
  root.toggleAttribute('data-dock-custom', custom);
  if (geo.l !== undefined) root.dataset.dockSide = 'left';
  else delete root.dataset.dockSide;
}

/** The place to save for a dock at distance r from the right and b from the bottom: from the nearest side and the nearest of
 *  top and bottom. The default distance from the right and the bottom is left out, so a dock there keeps following the default. */
function anchored(next: { r: number; b: number; w: number; h: number }, width: number, height: number, gap: number): Geo {
  const geo: Geo = {};
  if (next.r + next.w / 2 > width / 2) geo.l = Math.round(width - next.r - next.w);
  else if (Math.round(next.r) !== Math.round(gap)) geo.r = Math.round(next.r);
  if (next.b + next.h / 2 > height / 2) geo.t = Math.round(height - next.b - next.h);
  else if (Math.round(next.b) !== Math.round(gap)) geo.b = Math.round(next.b);
  return geo;
}

/** While a gesture runs, the page column holds still (it would otherwise slide and jump under the pointer), and once the dock
 *  is dropped it eases to make room at the new place. */
function freezePage(frozen: boolean) {
  const page = document.querySelector<HTMLElement>('.chat-page');
  if (!page) return;
  if (frozen) {
    const rect = page.getBoundingClientRect();
    page.style.marginLeft = `${rect.left}px`;
    page.style.maxWidth = `${rect.width}px`;
  } else {
    page.style.removeProperty('margin-left');
    page.style.removeProperty('max-width');
  }
}

function write(geo: Geo) {
  for (const key of KEYS) if (geo[key] === undefined) delete geo[key];
  try {
    if (Object.keys(geo).length) localStorage.setItem(KEY, JSON.stringify(geo));
    else localStorage.removeItem(KEY);
  } catch {
    // The layout then lasts until the page changes.
  }
  paint(geo);
}

/** Apply what is saved (the page may be older than the saved layout, for example after the back button). */
export function applyDock() {
  paint(read());
}

/** Back to the default place and size. The dock glides there, because the transition stays on. */
export function resetDock() {
  write({});
}

const CURSORS: Record<Edge | 'move', string> = {
  move: 'grabbing',
  n: 'ns-resize',
  s: 'ns-resize',
  w: 'ew-resize',
  e: 'ew-resize',
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
};

/** Adds the eight resize handles (four edges, four corners) and the header drag. `resized` runs after a resize, so the text box and the log can catch up. */
export function attachDock(panel: HTMLElement, resized: () => void) {
  const head = panel.querySelector<HTMLElement>('.chat-head')!;

  function gesture(event: PointerEvent, target: HTMLElement, kind: Edge | 'move') {
    if (root.dataset.chat !== 'dock' || !roomy.matches) return;
    const rect = panel.getBoundingClientRect();
    const unit = rem();
    const margin = unit / 2;
    const width = root.clientWidth;
    const height = innerHeight;
    // Start from what is on screen, not from what is saved: CSS may have clamped it.
    // (Minus the float animation's current lift, which is not part of the place.)
    const lift = parseFloat(getComputedStyle(panel).translate.split(' ')[1]) || 0;
    const from = { r: width - rect.right, b: height - (rect.bottom - lift), w: rect.width, h: rect.height };
    const next = { ...from };
    const threshold = kind === 'move' ? (event.pointerType === 'touch' ? 8 : 5) : 2;
    let moved = false;
    let frame = 0;

    // During the gesture the dock is placed from the right and the bottom; the saved place is worked out when it is dropped.
    const saved = read();
    const show = () => {
      frame = 0;
      paint(kind === 'move' ? { w: saved.w, h: saved.h, r: next.r, b: next.b } : next);
    };

    const started = startDrag(target, event, {
      onMove({ dx, dy }) {
        if (!moved) {
          if (Math.hypot(dx, dy) < threshold) return;
          moved = true;
          freezePage(true);
          root.classList.add('chat-dragging');
          root.style.setProperty('--drag-cursor', CURSORS[kind]);
          // The edges that move, one letter each ("n e"), so the stylesheet can light them.
          if (kind !== 'move') root.dataset.dockEdge = [...kind].join(' ');
        }
        if (kind === 'move') {
          next.r = clamp(from.r - dx, margin, width - from.w - margin);
          next.b = clamp(from.b - dy, margin, height - from.h - margin);
          // A light pull to the default gap from each edge, so the corners are easy to find again.
          // (The default gap is the margin, as in --dock-r and --dock-b in ChatHost.astro.)
          if (Math.abs(next.r - margin) < 12) next.r = margin;
          if (Math.abs(width - from.w - next.r - margin) < 12) next.r = width - from.w - margin;
          if (Math.abs(next.b - margin) < 12) next.b = margin;
          if (Math.abs(height - from.h - next.b - margin) < 12) next.b = height - from.h - margin;
        } else {
          // The edge opposite to the one being dragged stays where it is, and nothing leaves the window (the margin).
          const minW = 21 * unit;
          const minH = 20 * unit;
          if (kind.includes('w')) next.w = clamp(from.w - dx, minW, width - from.r - margin);
          if (kind.includes('e')) {
            next.w = clamp(from.w + dx, minW, from.w + from.r - margin);
            next.r = from.r - (next.w - from.w);
          }
          if (kind.includes('n')) next.h = clamp(from.h - dy, minH, height - from.b - margin);
          if (kind.includes('s')) {
            next.h = clamp(from.h + dy, minH, from.h + from.b - margin);
            next.b = from.b - (next.h - from.h);
          }
        }
        frame ||= requestAnimationFrame(show);
      },
      onEnd() {
        cancelAnimationFrame(frame);
        root.classList.remove('chat-dragging');
        root.style.removeProperty('--drag-cursor');
        delete root.dataset.dockEdge;
        if (!moved) return;
        // The click that ends a drag must not expand the chat (the header handles clicks).
        const swallow = (click: Event) => click.stopPropagation();
        addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', swallow, true), 100);
        if (kind === 'move') {
          // Only the place is saved, so a dock of the default size keeps following the default.
          write({ w: saved.w, h: saved.h, ...anchored(next, width, height, margin) });
        } else {
          write({ ...anchored(next, width, height, margin), w: Math.round(next.w), h: Math.round(next.h) });
          resized();
        }
        // After the new place is written, so the page eases from where it held still to its new room.
        freezePage(false);
      },
    });
    if (started) event.preventDefault();
  }

  head.addEventListener('pointerdown', (event) => {
    if ((event.target as Element).closest('button')) return;
    gesture(event, head, 'move');
  });

  // Each handle twice: inside the window, and in a frame above it that reaches a little outside (see chat.css).
  const grab = document.createElement('div');
  grab.className = 'chat-grab';
  grab.setAttribute('aria-hidden', 'true');
  for (const edge of ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'] as const) {
    for (const [prefix, parent] of [['chat-h', panel], ['chat-o', grab]] as const) {
      const handle = document.createElement('div');
      handle.className = `${prefix} ${prefix}-${edge}`;
      handle.setAttribute('aria-hidden', 'true');
      handle.addEventListener('pointerdown', (event) => gesture(event, handle, edge));
      handle.addEventListener('dblclick', () => resetDock());
      parent.append(handle);
    }
  }
  // Below the window: the ground shadow (see chat.css).
  const floor = document.createElement('div');
  floor.className = 'chat-floor';
  floor.setAttribute('aria-hidden', 'true');
  const ground = document.createElement('div');
  ground.className = 'chat-ground';
  floor.append(ground);
  document.body.append(floor, grab);
}
