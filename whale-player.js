// The poster is a normal watch link until a visitor chooses to load the player.
const gallery = document.getElementById("whale-videos");
let currentPlayer;

gallery.addEventListener("click", event => {
  const poster = event.target.closest("a.whale-poster");
  if (!poster || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const videoId = new URL(poster.href).searchParams.get("v");
  if (!/^[\w-]{11}$/.test(videoId)) return;

  event.preventDefault();
  if (currentPlayer) {
    if (currentPlayer.element instanceof HTMLVideoElement) currentPlayer.element.pause();
    currentPlayer.element.replaceWith(currentPlayer.poster);
  }

  const title = poster.closest("figure").querySelector("h3").textContent;
  if (poster.dataset.videoSrc) {
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.tabIndex = 0;
    video.setAttribute("aria-label", title);
    video.poster = poster.querySelector("img").src;
    video.src = poster.dataset.videoSrc;
    poster.replaceWith(video);
    video.focus({ preventScroll: true });
    video.play().catch(() => { /* Native controls remain available for manual playback. */ });
    currentPlayer = { element: video, poster };
    return;
  }

  const frame = document.createElement("iframe");
  const embed = new URL("https://www.youtube-nocookie.com/embed/" + videoId);
  embed.search = new URLSearchParams({ autoplay: "1", playsinline: "1", hl: document.documentElement.lang });
  frame.src = embed.href;
  frame.title = title;
  frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  poster.replaceWith(frame);
  frame.focus();
  currentPlayer = { element: frame, poster };
});
