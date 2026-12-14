/**
 * Compute shortest angular distance and next interpolated angle.
 * @param {number} currentAngle
 * @param {number} targetAngle
 * @param {number} [factor]
 * @returns {{ angle: number, settled: boolean }}
 */
export function stepAngle(currentAngle, targetAngle, factor = 0.08) {
  let diff = targetAngle - currentAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  if (Math.abs(diff) < 0.0005) {
    return { angle: targetAngle, settled: true };
  }
  return { angle: currentAngle + diff * factor, settled: false };
}

/**
 * Configure preview video autoplay with seamless animated WebP fallback when blocked or unavailable.
 * @param {HTMLElement | null} mediaBox
 * @param {HTMLVideoElement | null} demoVideo
 */
export function setupDemoPlayback(mediaBox, demoVideo) {
  if (!mediaBox || !demoVideo) return;

  const activateFallback = () => {
    mediaBox.classList.add("use-fallback");
  };

  demoVideo.muted = true;
  if (demoVideo.error) {
    activateFallback();
    return;
  }

  demoVideo.addEventListener("error", activateFallback, { once: true });
  demoVideo.addEventListener("timeupdate", () => {
    if (demoVideo.currentTime >= 0.5) {
      demoVideo.classList.add("is-ready");
    }
  });

  const ensurePlaying = () => {
    const playPromise = demoVideo.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        mediaBox.classList.add("use-fallback");
      });
    }
  };

  if (demoVideo.readyState >= 2) {
    ensurePlaying();
  } else {
    demoVideo.addEventListener("loadeddata", ensurePlaying, { once: true });
  }
}

/**
 * Configure the demo zoom lightbox modal.
 * @param {{
 *   mediaBox: HTMLElement | null,
 *   demoVideo: HTMLVideoElement | null,
 *   zoomTrigger: HTMLElement | null,
 *   lightbox: HTMLDialogElement | null,
 *   lightboxClose: HTMLElement | null,
 *   lightboxVideo: HTMLVideoElement | null
 * }} elements
 */
export function setupLightbox({
  mediaBox,
  demoVideo,
  zoomTrigger,
  lightbox,
  lightboxClose,
  lightboxVideo,
}) {
  if (!zoomTrigger || !lightbox || !lightboxClose || !lightboxVideo) return;

  const activateLightboxFallback = () => {
    lightbox.classList.add("use-fallback");
  };

  lightboxVideo.addEventListener("error", activateLightboxFallback, { once: true });

  const openLightbox = () => {
    const usingFallback = Boolean(
      mediaBox?.classList.contains("use-fallback") || lightboxVideo.error
    );
    lightbox.classList.toggle("use-fallback", usingFallback);
    lightbox.showModal();

    if (!usingFallback) {
      lightboxVideo.muted = true;
      if (demoVideo && demoVideo.currentTime > 0.5) {
        lightboxVideo.currentTime = demoVideo.currentTime;
      }
      const playPromise = lightboxVideo.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(activateLightboxFallback);
      }
    }
  };

  const closeLightbox = () => {
    lightboxVideo.pause();
    if (lightbox.open) {
      lightbox.close();
    }
  };

  zoomTrigger.addEventListener("click", openLightbox);
  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("close", () => lightboxVideo.pause());
  lightbox.addEventListener("click", (event) => {
    const target = /** @type {HTMLElement | null} */ (event.target);
    if (target === lightbox || target?.classList.contains("lightbox-shell")) {
      closeLightbox();
    }
  });
}

/**
 * Orbit the bi-color background glow smoothly toward pointer angle.
 * @param {Window} [win]
 * @param {Document} [doc]
 */
export function setupGlowRotation(win = window, doc = document) {
  if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const rootStyle = doc.documentElement.style;
  let currentAngle = -2.356;
  let targetAngle = currentAngle;
  let rafId = 0;

  const stepGlow = () => {
    const next = stepAngle(currentAngle, targetAngle, 0.08);
    currentAngle = next.angle;
    if (next.settled) {
      rafId = 0;
    } else {
      rafId = win.requestAnimationFrame(stepGlow);
    }

    const dx = Math.cos(currentAngle) * 46;
    const dy = Math.sin(currentAngle) * 52;
    rootStyle.setProperty("--glow-1-x", `${(50 + dx).toFixed(2)}%`);
    rootStyle.setProperty("--glow-1-y", `${(50 + dy).toFixed(2)}%`);
    rootStyle.setProperty("--glow-2-x", `${(50 - dx).toFixed(2)}%`);
    rootStyle.setProperty("--glow-2-y", `${(50 - dy).toFixed(2)}%`);
  };

  win.addEventListener(
    "pointermove",
    (event) => {
      const x = event.clientX / win.innerWidth - 0.5;
      const y = event.clientY / win.innerHeight - 0.5;
      if (Math.hypot(x, y) < 0.02) return;
      targetAngle = Math.atan2(y, x);
      if (!rafId) {
        rafId = win.requestAnimationFrame(stepGlow);
      }
    },
    { passive: true }
  );
}

/**
 * Initialize all interactive portfolio features in a browser document.
 * @param {Document} [doc]
 * @param {Window} [win]
 */
export function initPortfolio(doc = document, win = window) {
  const mediaBox = /** @type {HTMLElement | null} */ (doc.querySelector(".showcase-media"));
  const demoVideo = /** @type {HTMLVideoElement | null} */ (doc.querySelector(".demo-video"));

  setupDemoPlayback(mediaBox, demoVideo);

  setupLightbox({
    mediaBox,
    demoVideo,
    zoomTrigger: /** @type {HTMLElement | null} */ (doc.querySelector(".zoom-trigger")),
    lightbox: /** @type {HTMLDialogElement | null} */ (doc.querySelector(".video-lightbox")),
    lightboxClose: /** @type {HTMLElement | null} */ (doc.querySelector(".lightbox-close")),
    lightboxVideo: /** @type {HTMLVideoElement | null} */ (doc.querySelector(".lightbox-video")),
  });

  setupGlowRotation(win, doc);
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  initPortfolio(document, window);
}
