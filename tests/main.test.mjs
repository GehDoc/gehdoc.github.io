import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { stepAngle, setupDemoPlayback, setupLightbox, setupGlowRotation } from "../scripts/main.js";

/**
 * Minimal fake DOM element for testing browser module helpers in Node.
 */
class FakeElement {
  /**
   * @param {string} tagName
   */
  constructor(tagName) {
    this.tagName = tagName;
    this.open = false;
    this.muted = false;
    this.paused = false;
    this.readyState = 0;
    this.currentTime = 0;
    /** @type {Record<string, ((event?: any) => any)[]>} */
    this.listeners = {};
    /** @type {Set<string>} */
    const classSet = new Set();
    this.classList = {
      /** @param {string} name */
      add: (name) => classSet.add(name),
      /** @param {string} name */
      remove: (name) => classSet.delete(name),
      /** @param {string} name */
      contains: (name) => classSet.has(name),
      /** @param {string} name @param {boolean} [force] */
      toggle: (name, force) => {
        if (force === true) classSet.add(name);
        else if (force === false) classSet.delete(name);
        else if (classSet.has(name)) classSet.delete(name);
        else classSet.add(name);
      },
    };
  }

  /**
   * @param {string} eventName
   * @param {(event?: any) => any} listener
   */
  addEventListener(eventName, listener) {
    this.listeners[eventName] = this.listeners[eventName] || [];
    this.listeners[eventName].push(listener);
  }

  /**
   * @param {string} eventName
   * @param {any} [event]
   */
  async dispatch(eventName, event = {}) {
    for (const fn of this.listeners[eventName] || []) {
      await fn(event);
    }
  }

  showModal() {
    this.open = true;
  }

  close() {
    this.open = false;
  }

  pause() {
    this.paused = true;
  }
}

function createFakeDocument() {
  /** @type {Record<string, string>} */
  const cssVars = {};
  return {
    cssVars,
    documentElement: {
      style: {
        /** @param {string} key @param {string} value */
        setProperty: (key, value) => {
          cssVars[key] = value;
        },
      },
    },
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

describe("interactive setup helpers", () => {
  it("activates GIF fallback when video autoplay is rejected", async () => {
    const mediaBox = new FakeElement("div");
    const video = new FakeElement("video");
    video.readyState = 3;
    /** @type {any} */ (video).play = () => Promise.reject(new Error("NotAllowedError"));

    setupDemoPlayback(/** @type {any} */ (mediaBox), /** @type {any} */ (video));
    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.equal(video.muted, true);
    assert.equal(mediaBox.classList.contains("use-fallback"), true);
  });

  it("reveals demo video once playback passes 0.5s", async () => {
    const mediaBox = new FakeElement("div");
    const video = new FakeElement("video");
    video.readyState = 3;
    /** @type {any} */ (video).play = () => Promise.resolve();

    setupDemoPlayback(/** @type {any} */ (mediaBox), /** @type {any} */ (video));
    video.currentTime = 0.6;
    await video.dispatch("timeupdate");

    assert.equal(video.classList.contains("is-ready"), true);
  });

  it("opens lightbox synced to preview timestamp and pauses on close", async () => {
    const mediaBox = new FakeElement("div");
    const demoVideo = new FakeElement("video");
    demoVideo.currentTime = 4.2;
    const zoomTrigger = new FakeElement("button");
    const lightbox = new FakeElement("dialog");
    const lightboxClose = new FakeElement("button");
    const lightboxVideo = new FakeElement("video");
    /** @type {any} */ (lightboxVideo).play = () => Promise.resolve();

    setupLightbox({
      mediaBox: /** @type {any} */ (mediaBox),
      demoVideo: /** @type {any} */ (demoVideo),
      zoomTrigger: /** @type {any} */ (zoomTrigger),
      lightbox: /** @type {any} */ (lightbox),
      lightboxClose: /** @type {any} */ (lightboxClose),
      lightboxVideo: /** @type {any} */ (lightboxVideo),
    });

    await zoomTrigger.dispatch("click");
    assert.equal(lightbox.open, true);
    assert.equal(lightboxVideo.currentTime, 4.2);

    await lightboxClose.dispatch("click");
    assert.equal(lightbox.open, false);
    assert.equal(lightboxVideo.paused, true);
  });

  it("updates glow CSS variables on pointermove when motion is allowed", () => {
    const doc = createFakeDocument();
    /** @type {Record<string, (e: any) => void>} */
    const winListeners = {};
    /** @type {(() => void)[]} */
    const frames = [];

    const fakeWin = {
      innerWidth: 1000,
      innerHeight: 1000,
      matchMedia: () => ({ matches: false }),
      /** @param {() => void} cb */
      requestAnimationFrame: (cb) => {
        frames.push(cb);
        return frames.length;
      },
      /** @param {string} name @param {(e: any) => void} cb */
      addEventListener: (name, cb) => {
        winListeners[name] = cb;
      },
    };

    setupGlowRotation(/** @type {any} */ (fakeWin), /** @type {any} */ (doc));
    winListeners.pointermove({ clientX: 900, clientY: 500 });
    assert.equal(frames.length, 1);
    frames[0]();
    assert.ok(doc.cssVars["--glow-1-x"]);
    assert.ok(doc.cssVars["--glow-2-y"]);
  });

  it("skips glow listener when prefers-reduced-motion is reduce", () => {
    const doc = createFakeDocument();
    let attached = false;
    const fakeWin = {
      matchMedia: () => ({ matches: true }),
      addEventListener: () => {
        attached = true;
      },
    };

    setupGlowRotation(/** @type {any} */ (fakeWin), /** @type {any} */ (doc));
    assert.equal(attached, false);
  });
});
