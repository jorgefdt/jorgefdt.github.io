function loadProjects() {
  projects.forEach((project, i) => createProject(i, project));
  // let i0 = 3;
  // for (let i = i0; i < i0 + 3; i++) {
  //   createProject(i, projects[i]);
  // }
}

const previews = [];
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

function createVideoPreview(media) {
  const id = new URL(media.url).pathname.split("/").pop();
  const base = "./assets/previews/" + id;
  const link = document.createElement("a");
  link.className = "project-video-preview";
  link.href = "https://www.youtube.com/watch?v=" + id;
  if (media.whRatio) link.style.aspectRatio = String(media.whRatio);
  const image = document.createElement("img");
  image.loading = "lazy";
  image.alt = "";
  image.src = base + ".jpg";
  const label = document.createElement("span");
  label.textContent = "Watch full video";
  link.append(image, label);
  previews.push({ link, image, base, playing: false });
  return link;
}

loadProjects();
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


// Assume the template structure is valid.
function createProject(id, projectData) {
  var projectNode = cloneTemplate("project-template");

  // Inflate multiline strings to one string.
  if (Array.isArray(projectData.description)) {
    projectData.description = projectData.description.join('<br/>\n');
  }

  // Configure project from project data.
  projectNode.querySelectorAll(".j-project-title")[0].innerHTML = projectData.name;
  projectNode.querySelectorAll(".j-project-desc")[0].innerHTML = projectData.description;
  const projMediaNode = projectNode.querySelectorAll(".j-project-media")[0];

  // Add media nodes as single node or carousel.
  const mediaDatas = projectData.media;
  if (mediaDatas.length == 0) {
    console.warn("Found no media data for project: " + projectData.name);
  } else if (mediaDatas.length == 1) {
    addFirstMediaNode(projectData.media, projMediaNode);
  } else { // mediaDatas.length > 1
    addMediaNodesAsCarousel(projectData.media, projMediaNode);
  }

  // Add project to the container.
  document.getElementById("projects-container").appendChild(projectNode);
}


// Creates DOM node for only the first media data and adds it to projectNode.
function addFirstMediaNode(mediaDatas, projMediaNode) {
  if (mediaDatas.length > 0) {
    const mediaData = mediaDatas[0];
    const node = createMediaNode(mediaData);
    if (node) {
      projMediaNode.appendChild(node);
      
      // Add custom media height for individual media (not carrousel).
      customizeNodeHeight(projMediaNode, mediaData);
    } else {
      console.warn("Could not create node for mediaData: " + mediaData);
    }
  }
}

// Creates DOM node for each media data and add them to a carousel in projectNode.
function addMediaNodesAsCarousel(mediaDatas, projMediaNode) {
  //const carouselItemsClassname = ".uk-slider-items";
  const carouselItemsClassname = ".uk-slideshow-items";
  
  const carouselNode = cloneTemplate("carusel-media-template");
  if (!carouselNode) {
    console.warn("Could not find carousel at '#carusel-media-template'");
    return;
  }

  var ulNode = carouselNode.querySelectorAll(carouselItemsClassname)[0];
  if (!ulNode) {
    console.warn("Could not find ulNode at " + carouselItemsClassname);
    return;
  }
      
  // Add carousel to media node.
  projMediaNode.appendChild(carouselNode);

  // Add each media node as a page (an <li>) in the carousel.
  mediaDatas.forEach(mediaData => {
    var node = createMediaNode(mediaData);
    if (node) {
      var liNode = document.createElement("li");
      ulNode.appendChild(liNode);
      liNode.appendChild(node);

      // Add overlay.
      addOverlay(liNode, mediaData);

      // Add custom media height for carrousel media.
      customizeNodeHeight(ulNode, mediaData);
    } else {
      console.warn("Could not create node for mediaData: " + mediaData);
    }
  });
}

// Creates DOM node to display mediaData. Returns null if error.
function createMediaNode(mediaData) {
  var mediaTemplate;
  if (mediaData.type == "videoIframe") {
    return createVideoPreview(mediaData);
  } else if (mediaData.type == "video") {
    mediaTemplate = "video-media-template";
  } else if (mediaData.type == "image") {
    mediaTemplate = "img-media-template";
  } else if (mediaData.type == "image-tall") {
    mediaTemplate = "img-tall-media-template";
  }

  var mediaNode = null;
  if (mediaTemplate) {
    var n = cloneTemplate(mediaTemplate);
    
    // Identify individual media sources.
    var ns = n.querySelectorAll(".j-source")[0];
    if (ns) {
      ns.setAttribute("src", mediaData.url);
      mediaNode = n;

      // Add custom media height.
      customizeNodeHeight(ns, mediaData);      

      // Make media clicable.
      mediaNode = makeClicable(mediaNode, mediaData.url);
    }    
  }

  return mediaNode;
}


function makeClicable(node, url) {
  const linkNode = document.createElement("a");
  linkNode.setAttribute("href", url);
  linkNode.appendChild(node);
  
  // const formatNode = document.createElement("div");
  // formatNode.style = "background-color: #ffd700;";
  // formatNode.appendChild(node);  
  // linkNode.appendChild(formatNode);

  return linkNode;
}


// If possible, modifies node height dinamically as specified by mediaData.
function customizeNodeHeight(node, mediaData) {
  if (mediaData.whRatio) {
    // Compute height from the configured project width and the requested w/r ratio.
    node.style.height = (siteConfig.projectWidth / mediaData.whRatio).toFixed() + "px";;
  } else if (mediaData.height) {
    node.style.height = mediaData.height;
  }
}

// If possible, adds an overlay as specified by mediaData.
function addOverlay(node, mediaData) {
  if (mediaData.overlay) {
    var overlayNode = document.createElement("div");
    overlayNode.innerHTML = mediaData.overlay;
    overlayNode.classList.add("uk-position-center");
    overlayNode.classList.add("uk-overlay");
    overlayNode.classList.add("uk-light");
    overlayNode.style = "color: #ffd700; font-size: 20px; font-weight: 700;";
    node.appendChild(overlayNode);
  }
}

// Creates a clone of the template with the specified id and returns it.
function cloneTemplate(templateId) {
  // Get the template.
  var template = document.getElementById(templateId).content;

  // Clone the template.
  return template.cloneNode(true);
}
