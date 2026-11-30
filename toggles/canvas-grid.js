// The renderer's #editor-border is a CSS quad with the step's design width
// and height. Its camera transform already includes zoom, pan and centering;
// #cssCanvas itself is only the viewport. A child of the border therefore
// draws in step coordinates, including on empty steps, below the widgets.
// Only extension-owned DOM is changed: Tulip keeps its background, transforms,
// event handling and saved layout. This script also runs in editor frames,
// where the top document's __tulbeltLib helpers may not be available.

(() => {
  const FEATURE_ID = "show-canvas-grid";
  const STORAGE_KEY = "toggles";
  const OVERLAY_ID = "tulbelt-canvas-grid";
  const GRID_SIZE = 25;
  const EDITOR_PATH = /^(?:\/w\/[^/]+)?\/apps\/[^/]+\/versions\/[^/]+(?:\/|$)/;

  let enabled = false;
  let overlay = null;
  let observer = null;
  let sweep = null;
  let frame = null;
  let revision = 0;

  function contextValid() {
    try {
      return Boolean(chrome.runtime?.id);
    } catch (_) {
      return false;
    }
  }

  function inEditor() {
    if (EDITOR_PATH.test(location.pathname)) return true;
    // A same-origin editor frame may not carry the app route itself.
    try {
      return window !== window.top && EDITOR_PATH.test(window.top.location.pathname);
    } catch (_) {
      return false;
    }
  }

  function removeGrid() {
    overlay?.remove();
    overlay = null;
  }

  function reconcile() {
    frame = null;
    if (!contextValid()) {
      setEnabled(false);
      return;
    }
    const canvas = inEditor() && document.getElementById("cssCanvas");
    const border = canvas && canvas.querySelector("#editor-border");
    // Fail closed on unfamiliar renderers; a viewport-sized pattern would
    // silently misrepresent 25 design pixels when the editor zooms.
    if (!enabled || !border || border.tagName !== "DIV") {
      removeGrid();
      return;
    }
    if (overlay?.parentElement === border) return;
    removeGrid();
    overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.setAttribute("aria-hidden", "true");
    overlay.style.cssText = `
      position: absolute;
      inset: 0;
      pointer-events: none;
      user-select: none;
      background-image:
        linear-gradient(to right, rgba(112, 128, 144, 0.38) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(112, 128, 144, 0.38) 1px, transparent 1px);
      background-size: ${GRID_SIZE}px ${GRID_SIZE}px;
      background-position: 0 0;
      background-repeat: repeat;
    `;
    border.appendChild(overlay);
    // The expected renderer positions the border itself. Never change its
    // positioning to accommodate a different renderer or containing block.
    if (overlay.offsetParent !== border) removeGrid();
  }

  function schedule() {
    if (enabled && frame === null) frame = requestAnimationFrame(reconcile);
  }

  function setEnabled(next) {
    if (enabled === next) return;
    enabled = next;
    if (enabled) {
      observer = new MutationObserver((mutations) => {
        // Ignore our own append/remove operations, especially when an
        // unsupported containing block makes mounting fail. Native removal
        // of an attached grid should still be repaired immediately.
        if (
          (overlay && !overlay.isConnected) ||
          mutations.some((record) =>
            [...record.addedNodes, ...record.removedNodes].some(
              (node) => node.nodeType === 1 && node.id !== OVERLAY_ID,
            ),
          )
        )
          schedule();
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
      // Covers SPA route changes without a DOM mutation and orphaned scripts
      // after an extension reload. Mutation updates handle normal mounting.
      sweep = setInterval(schedule, 1000);
      schedule();
    } else {
      observer?.disconnect();
      observer = null;
      clearInterval(sweep);
      sweep = null;
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      removeGrid();
    }
  }

  async function sync() {
    const current = ++revision;
    try {
      const { [STORAGE_KEY]: toggles = {} } = await chrome.storage.local.get(STORAGE_KEY);
      if (current === revision && contextValid()) setEnabled(toggles[FEATURE_ID] === true);
    } catch (_) {
      if (current === revision) setEnabled(false);
    }
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes[STORAGE_KEY]) return;
    revision++;
    setEnabled(contextValid() && changes[STORAGE_KEY].newValue?.[FEATURE_ID] === true);
  });
  window.addEventListener("pagehide", () => {
    revision++;
    setEnabled(false);
  });
  window.addEventListener("pageshow", () => void sync());
  void sync();
})();
