import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { stepAngle, setupDemoPlayback, setupLightbox, setupGlowRotation } from "../scripts/main.js";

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
    <dialog class="video-lightbox">
      <div class="lightbox-shell">
        <button type="button" class="lightbox-close"></button>
        <video class="lightbox-video"></video>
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

  // Happy DOM does not implement top-layer showModal/close or media decoding.
  lightbox.showModal = () => {
    lightbox.setAttribute("open", "");
  };
  lightbox.close = () => {
    lightbox.removeAttribute("open");
    lightbox.dispatchEvent(new win.Event("close"));
  };

  return {
    win,
    doc,
    mediaBox,
    demoVideo,
    zoomTrigger,
    lightbox,
    lightboxClose,
    lightboxVideo,
  };
}

describe("angle interpolation", () => {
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
  it("activates WebP fallback when video autoplay is rejected", async () => {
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

  it("activates WebP fallback when demoVideo already has an error or emits error", async () => {
    const first = createTestDom();
    Object.defineProperty(first.demoVideo, "error", { value: { code: 4 }, configurable: true });
    setupDemoPlayback(first.mediaBox, first.demoVideo);
    assert.equal(first.mediaBox.classList.contains("use-fallback"), true);
    await first.win.close();

    const second = createTestDom();
    setupDemoPlayback(second.mediaBox, second.demoVideo);
    second.demoVideo.dispatchEvent(new second.win.Event("error"));
    assert.equal(second.mediaBox.classList.contains("use-fallback"), true);
    await second.win.close();
  });

  it("activates lightbox WebP fallback on video error", async () => {
    const { win, mediaBox, demoVideo, zoomTrigger, lightbox, lightboxClose, lightboxVideo } =
      createTestDom();
    lightboxVideo.play = () => Promise.resolve();

    setupLightbox({
      mediaBox,
      demoVideo,
      zoomTrigger,
      lightbox,
      lightboxClose,
      lightboxVideo,
    });

    zoomTrigger.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
    lightboxVideo.dispatchEvent(new win.Event("error"));
    assert.equal(lightbox.classList.contains("use-fallback"), true);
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
