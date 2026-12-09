/**
 * @typedef {Object} HistoryRelease
 * @property {string} version
 * @property {string} title
 * @property {string} url
 */

/**
 * @typedef {Object} HistoryProject
 * @property {string} repo
 * @property {string} summary
 * @property {HistoryRelease[]} [releases]
 */

/**
 * @typedef {Object} HistoryEntry
 * @property {string} week
 * @property {string} date
 * @property {string} punchline
 * @property {HistoryProject[]} [projects]
 */

/**
 * Validate and sanitize an external HTTPS URL.
 * @param {string} rawUrl
 * @returns {string | null}
 */
export function toSafeHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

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
 * Render weekly project history entries into a target container element.
 * @param {HTMLElement} panel
 * @param {HistoryEntry[]} entries
 * @param {Document} [doc]
 */
export function renderHistory(panel, entries, doc = document) {
  const list = doc.createElement("ol");
  list.className = "history-list";

  for (const entry of entries) {
    const item = doc.createElement("li");
    item.className = "history-item";

    const meta = doc.createElement("div");
    meta.className = "history-item-meta";

    const week = doc.createElement("span");
    week.textContent = entry.week;

    const date = doc.createElement("time");
    date.className = "history-item-date";
    date.dateTime = entry.date;
    date.textContent = `· ${entry.date}`;

    meta.append(week, date);

    const punchline = doc.createElement("p");
    punchline.className = "history-item-punchline";
    punchline.textContent = entry.punchline;

    const projects = doc.createElement("div");
    projects.className = "history-projects";

    for (const project of entry.projects || []) {
      const card = doc.createElement("section");
      card.className = "history-project";

      const repoName = doc.createElement("h3");
      repoName.className = "history-project-name";
      repoName.textContent = project.repo;

      const summary = doc.createElement("p");
      summary.className = "history-summary";
      summary.textContent = project.summary;

      card.append(repoName, summary);

      if (Array.isArray(project.releases) && project.releases.length > 0) {
        const releases = doc.createElement("ul");
        releases.className = "history-releases";

        for (const rel of project.releases) {
          const li = doc.createElement("li");
          li.className = "history-release";

          const version = doc.createElement("span");
          version.className = "history-release-version";
          version.textContent = rel.version;

          const safeUrl = toSafeHttpsUrl(rel.url);
          if (safeUrl) {
            const link = doc.createElement("a");
            link.className = "history-link";
            link.textContent = rel.title;
            link.href = safeUrl;
            link.target = "_blank";
            link.rel = "noopener";
            li.append(version, link);
          } else {
            const label = doc.createElement("span");
            label.className = "history-link";
            label.textContent = rel.title;
            li.append(version, label);
          }

          releases.append(li);
        }

        card.append(releases);
      }

      projects.append(card);
    }

    item.append(meta, punchline, projects);
    list.append(item);
  }

  panel.replaceChildren(list);
}

/**
 * Configure preview video autoplay with seamless GIF fallback when blocked.
 * @param {HTMLElement | null} mediaBox
 * @param {HTMLVideoElement | null} demoVideo
 */
export function setupDemoPlayback(mediaBox, demoVideo) {
  if (!mediaBox || !demoVideo) return;

  demoVideo.muted = true;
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

  const openLightbox = () => {
    const usingFallback = Boolean(mediaBox?.classList.contains("use-fallback"));
    lightbox.classList.toggle("use-fallback", usingFallback);
    lightbox.showModal();

    if (!usingFallback) {
      lightboxVideo.muted = true;
      if (demoVideo && demoVideo.currentTime > 0.5) {
        lightboxVideo.currentTime = demoVideo.currentTime;
      }
      lightboxVideo.play().catch(() => {
        lightbox.classList.add("use-fallback");
      });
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
 * Configure the project history modal and lazy-loading from data/history.json.
 * @param {{
 *   historyTrigger: HTMLElement | null,
 *   historyModal: HTMLDialogElement | null,
 *   historyClose: HTMLElement | null,
 *   historyPanel: HTMLElement | null
 * }} elements
 * @param {{ fetchImpl?: typeof fetch, doc?: Document }} [deps]
 */
export function setupHistoryModal(
  { historyTrigger, historyModal, historyClose, historyPanel },
  deps = {}
) {
  if (!historyTrigger || !historyModal || !historyClose || !historyPanel) return;

  const fetchFn = deps.fetchImpl || fetch;
  const doc = deps.doc || document;
  let historyLoaded = false;

  const openHistory = async () => {
    historyModal.showModal();
    if (historyLoaded) return;

    try {
      const res = await fetchFn("./data/history.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      /** @type {{ entries?: HistoryEntry[] }} */
      const data = await res.json();
      renderHistory(historyPanel, data.entries || [], doc);
      historyLoaded = true;
    } catch {
      const msg = doc.createElement("p");
      msg.className = "history-status";
      msg.textContent =
        "Unable to load data/history.json. Serve the site via HTTP to inspect the full timeline.";
      historyPanel.replaceChildren(msg);
    }
  };

  const closeHistory = () => {
    if (historyModal.open) {
      historyModal.close();
    }
  };

  historyTrigger.addEventListener("click", openHistory);
  historyClose.addEventListener("click", closeHistory);
  historyModal.addEventListener("click", (event) => {
    const target = /** @type {HTMLElement | null} */ (event.target);
    if (target === historyModal || target?.classList.contains("lightbox-shell")) {
      closeHistory();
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

  setupHistoryModal(
    {
      historyTrigger: /** @type {HTMLElement | null} */ (doc.querySelector(".history-trigger")),
      historyModal: /** @type {HTMLDialogElement | null} */ (doc.querySelector(".history-modal")),
      historyClose: /** @type {HTMLElement | null} */ (doc.querySelector(".history-close")),
      historyPanel: /** @type {HTMLElement | null} */ (doc.querySelector(".history-panel")),
    },
    { doc }
  );

  setupGlowRotation(win, doc);
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  initPortfolio(document, window);
}
