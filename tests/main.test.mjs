import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import {
  toSafeHttpsUrl,
  stepAngle,
  renderHistory,
  setupDemoPlayback,
  setupLightbox,
  setupHistoryModal,
  setupGlowRotation,
} from "../scripts/main.js";

/**
 * Create a fresh Happy DOM document containing the interactive portfolio elements.
 */
function createTestDom() {
  const win = new Window({ url: "https://gehdoc.github.io/" });
  const doc = win.document;
  doc.body.innerHTML = `
    <div class="showcase-media">
      <video class="demo-video"></video>
      <button type="button" class="zoom-trigger"></button>
    </div>
    <button type="button" class="history-trigger"></button>
    <dialog class="video-lightbox">
      <div class="lightbox-shell">
        <button type="button" class="lightbox-close"></button>
        <video class="lightbox-video"></video>
      </div>
    </dialog>
    <dialog class="history-modal">
      <div class="lightbox-shell">
        <button type="button" class="history-close"></button>
        <div class="history-panel"></div>
      </div>
    </dialog>
  `;

  /** @param {string} selector */
  const query = (selector) => /** @type {any} */ (doc.querySelector(selector));

  const mediaBox = query(".showcase-media");
  const demoVideo = query(".demo-video");
  const zoomTrigger = query(".zoom-trigger");
  const lightbox = query(".video-lightbox");
  const lightboxClose = query(".lightbox-close");
  const lightboxVideo = query(".lightbox-video");
  const historyTrigger = query(".history-trigger");
  const historyModal = query(".history-modal");
  const historyClose = query(".history-close");
  const historyPanel = query(".history-panel");

  for (const dialog of [lightbox, historyModal]) {
    // Happy DOM does not implement top-layer showModal/close.
    dialog.showModal = () => {
      dialog.setAttribute("open", "");
    };
    dialog.close = () => {
      dialog.removeAttribute("open");
      dialog.dispatchEvent(new win.Event("close"));
    };
  }

  return {
    win,
    doc,
    mediaBox,
    demoVideo,
    zoomTrigger,
    lightbox,
    lightboxClose,
    lightboxVideo,
    historyTrigger,
    historyModal,
    historyClose,
    historyPanel,
  };
}

describe("URL and angle interpolation", () => {
  it("allows only https URLs", () => {
    assert.equal(toSafeHttpsUrl("https://github.com/GehDoc"), "https://github.com/GehDoc");
    assert.equal(toSafeHttpsUrl("http://example.com"), null);
    assert.equal(toSafeHttpsUrl("javascript:alert(1)"), null);
    assert.equal(toSafeHttpsUrl("not a url"), null);
  });

  it("interpolates angles via shortest path across PI seam", () => {
    const res = stepAngle(Math.PI - 0.1, -Math.PI + 0.1, 0.5);
    assert.equal(res.settled, false);
    assert.ok(Math.abs(res.angle - Math.PI) < 0.001);

    const settled = stepAngle(1.0, 1.0001, 0.08);
    assert.equal(settled.settled, true);
    assert.equal(settled.angle, 1.0001);
  });
});

describe("DOM interactions with happy-dom", () => {
  it("activates GIF fallback when video autoplay is rejected", async () => {
    const { win, mediaBox, demoVideo } = createTestDom();
    Object.defineProperty(demoVideo, "readyState", { value: 3, configurable: true });
    demoVideo.play = () => Promise.reject(new Error("NotAllowedError"));

    setupDemoPlayback(mediaBox, demoVideo);
    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.equal(demoVideo.muted, true);
    assert.equal(mediaBox.classList.contains("use-fallback"), true);
    await win.close();
  });

  it("reveals demo video once playback passes 0.5s", async () => {
    const { win, mediaBox, demoVideo } = createTestDom();
    Object.defineProperty(demoVideo, "readyState", { value: 3, configurable: true });
    demoVideo.play = () => Promise.resolve();

    setupDemoPlayback(mediaBox, demoVideo);
    demoVideo.currentTime = 0.6;
    demoVideo.dispatchEvent(new win.Event("timeupdate"));

    assert.equal(demoVideo.classList.contains("is-ready"), true);
    await win.close();
  });

  it("opens lightbox synced to preview timestamp and pauses on close", async () => {
    const { win, mediaBox, demoVideo, zoomTrigger, lightbox, lightboxClose, lightboxVideo } =
      createTestDom();
    let paused = false;
    demoVideo.currentTime = 4.2;
    lightboxVideo.play = () => Promise.resolve();
    lightboxVideo.pause = () => {
      paused = true;
    };

    setupLightbox({
      mediaBox,
      demoVideo,
      zoomTrigger,
      lightbox,
      lightboxClose,
      lightboxVideo,
    });

    zoomTrigger.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
    assert.equal(lightbox.open, true);
    assert.equal(lightboxVideo.currentTime, 4.2);

    lightboxClose.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
    assert.equal(lightbox.open, false);
    assert.equal(paused, true);
    await win.close();
  });

  it("renders per-project summaries and sanitizes unsafe release links", async () => {
    const { win, doc, historyPanel } = createTestDom();

    renderHistory(
      historyPanel,
      [
        {
          week: "2026-W50",
          date: "2026-12-07",
          punchline: "Lottie support shipped.",
          projects: [
            {
              repo: "svg-to-video",
              summary: "Added Lottie (.json) rendering across Web Studio, CLI, and MCP.",
              releases: [
                {
                  version: "v0.47.0",
                  title: "Lottie Support",
                  url: "https://github.com/GehDoc/svg-to-video/releases/tag/v0.47.0",
                },
                {
                  version: "v0.0.0",
                  title: "Unsafe Link",
                  url: "javascript:alert(1)",
                },
              ],
            },
          ],
        },
      ],
      /** @type {any} */ (doc)
    );

    const anchor = historyPanel.querySelector("a.history-link");
    assert.ok(anchor);
    assert.equal(
      anchor.getAttribute("href"),
      "https://github.com/GehDoc/svg-to-video/releases/tag/v0.47.0"
    );
    const fallbackSpan = historyPanel.querySelector("span.history-link");
    assert.ok(fallbackSpan);
    assert.equal(fallbackSpan.textContent, "Unsafe Link");
    await win.close();
  });

  it("loads data/history.json once when History modal opens", async () => {
    const { win, doc, historyTrigger, historyModal, historyClose, historyPanel } = createTestDom();
    let fetchCount = 0;
    /** @type {typeof fetch} */
    const fetchMock = async () => {
      fetchCount++;
      return new Response(
        JSON.stringify({
          entries: [
            {
              week: "2026-W50",
              date: "2026-12-07",
              punchline: "Lottie support",
              projects: [{ repo: "svg-to-video", summary: "Details", releases: [] }],
            },
          ],
        }),
        { status: 200 }
      );
    };

    setupHistoryModal(
      { historyTrigger, historyModal, historyClose, historyPanel },
      { fetchImpl: fetchMock, doc: /** @type {any} */ (doc) }
    );

    historyTrigger.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(historyModal.open, true);
    assert.equal(fetchCount, 1);
    assert.ok(historyPanel.querySelector("ol.history-list"));

    historyTrigger.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
    assert.equal(fetchCount, 1);

    historyClose.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
    assert.equal(historyModal.open, false);
    await win.close();
  });

  it("updates glow CSS variables on pointermove when motion is allowed", async () => {
    const { win, doc } = createTestDom();
    /** @type {(() => void)[]} */
    const frames = [];
    Object.defineProperty(win, "matchMedia", {
      value: () => ({ matches: false }),
      configurable: true,
    });
    Object.defineProperty(win, "requestAnimationFrame", {
      value: (/** @type {() => void} */ cb) => {
        frames.push(cb);
        return frames.length;
      },
      configurable: true,
    });
    Object.defineProperty(win, "innerWidth", { value: 1000, configurable: true });
    Object.defineProperty(win, "innerHeight", { value: 1000, configurable: true });

    setupGlowRotation(/** @type {any} */ (win), /** @type {any} */ (doc));
    const pointerEvent = new win.Event("pointermove");
    Object.assign(pointerEvent, { clientX: 900, clientY: 500 });
    win.dispatchEvent(pointerEvent);

    assert.equal(frames.length, 1);
    frames[0]();
    assert.notEqual(doc.documentElement.style.getPropertyValue("--glow-1-x"), "");
    assert.notEqual(doc.documentElement.style.getPropertyValue("--glow-2-y"), "");
    await win.close();
  });

  it("skips glow listener when prefers-reduced-motion is reduce", async () => {
    const { win, doc } = createTestDom();
    Object.defineProperty(win, "matchMedia", {
      value: () => ({ matches: true }),
      configurable: true,
    });

    setupGlowRotation(/** @type {any} */ (win), /** @type {any} */ (doc));
    const pointerEvent = new win.Event("pointermove");
    Object.assign(pointerEvent, { clientX: 900, clientY: 500 });
    win.dispatchEvent(pointerEvent);

    assert.equal(doc.documentElement.style.getPropertyValue("--glow-1-x"), "");
    await win.close();
  });
});
