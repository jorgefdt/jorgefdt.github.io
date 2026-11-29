const previews = Array.from(document.querySelectorAll("[data-video-id]"), element => ({
  element,
  player: null,
  timer: null
}));
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
let previewFrame = 0;

function schedulePreviews() {
  if (!previewFrame) previewFrame = requestAnimationFrame(updatePreviews);
}

function updatePreviews() {
  previewFrame = 0;
  const candidates = [];
  if (!document.hidden && !motionPreference.matches && !navigator.connection?.saveData) {
    for (const preview of previews) {
      const slide = preview.element.closest("li");
      if (slide && !slide.classList.contains("uk-active")) continue;
      const rect = preview.element.getBoundingClientRect();
      const width = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(rect.left, 0));
      const height = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      const ratio = width * height / (rect.width * rect.height);
      if (ratio >= 0.5) candidates.push({ preview, ratio });
    }
  }
  candidates.sort((a, b) => b.ratio - a.ratio || Number(Boolean(b.preview.player || b.preview.timer)) - Number(Boolean(a.preview.player || a.preview.timer)));
  const winners = new Set();
  const cards = new Set();
  for (const { preview } of candidates) {
    const card = preview.element.closest(".j-project");
    if (cards.has(card)) continue;
    cards.add(card);
    winners.add(preview);
    if (winners.size === 2) break;
  }
  for (const preview of previews) {
    if (!winners.has(preview)) {
      clearTimeout(preview.timer);
      preview.timer = null;
      preview.player?.remove();
      preview.player = null;
    } else if (!preview.player && !preview.timer) {
      // Skip player downloads for cards that only flash past during a scroll.
      preview.timer = setTimeout(() => {
        preview.timer = null;
        const id = preview.element.dataset.videoId;
        const player = document.createElement("iframe");
        player.title = preview.element.closest(".j-project").querySelector(".j-project-title").textContent;
        player.allow = "autoplay; encrypted-media; picture-in-picture";
        player.tabIndex = -1;
        player.referrerPolicy = "strict-origin-when-cross-origin";
        player.src = "https://www.youtube-nocookie.com/embed/" + id +
          "?autoplay=1&mute=1&playsinline=1&controls=0&loop=1&playlist=" + id;
        preview.player = player;
        preview.element.insertBefore(player, preview.element.querySelector("a"));
      }, 350);
    }
  }
}

const projectList = document.getElementById("projects-container");
new ResizeObserver(schedulePreviews).observe(projectList);
new MutationObserver(schedulePreviews).observe(projectList, {
  subtree: true, attributes: true, attributeFilter: ["class"]
});
window.addEventListener("scroll", schedulePreviews, { passive: true });
window.addEventListener("resize", schedulePreviews);
motionPreference.addEventListener("change", schedulePreviews);
navigator.connection?.addEventListener("change", schedulePreviews);
document.addEventListener("visibilitychange", updatePreviews);
schedulePreviews();
