const previews = Array.from(document.querySelectorAll("[data-preview]"), link => ({
  link,
  image: link.querySelector("img"),
  base: link.dataset.preview,
  playing: false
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
      const slide = preview.link.closest("li");
      if (slide && !slide.classList.contains("uk-active")) continue;
      const rect = preview.link.getBoundingClientRect();
      const width = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(rect.left, 0));
      const height = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      const ratio = width * height / (rect.width * rect.height);
      if (ratio >= 0.5) candidates.push({ preview, ratio });
    }
  }
  candidates.sort((a, b) => b.ratio - a.ratio || b.preview.playing - a.preview.playing);
  const winners = new Set();
  const cards = new Set();
  for (const { preview } of candidates) {
    const card = preview.link.closest(".j-project");
    if (cards.has(card)) continue;
    cards.add(card);
    winners.add(preview);
    if (winners.size === 2) break;
  }
  for (const preview of previews) {
    const playing = winners.has(preview);
    if (playing === preview.playing) continue;
    preview.playing = playing;
    preview.image.src = preview.base + (playing ? ".webp" : ".jpg");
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
