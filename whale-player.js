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
  if (currentPlayer) currentPlayer.frame.replaceWith(currentPlayer.poster);

  const frame = document.createElement("iframe");
  const embed = new URL("https://www.youtube-nocookie.com/embed/" + videoId);
  embed.search = new URLSearchParams({ autoplay: "1", playsinline: "1", hl: document.documentElement.lang });
  frame.src = embed.href;
  frame.title = poster.closest("figure").querySelector("h3").textContent;
  frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  poster.replaceWith(frame);
  frame.focus();
  currentPlayer = { frame, poster };
});
