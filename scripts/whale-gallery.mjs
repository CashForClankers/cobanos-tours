import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const clips = JSON.parse(await readFile(new URL("scripts/whale-clips.json", root)));
const check = process.argv.includes("--check");
const escape = text => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const start = "<!-- whale gallery: start -->";
const end = "<!-- whale gallery: end -->";

function card(clip, lang) {
  if (!/^[\w-]{11}$/.test(clip.id)) throw new Error("Expected a YouTube video ID for " + clip.poster);
  const { title, caption, alt } = clip[lang];
  const duration = Math.floor(clip.seconds / 60) + ":" + String(clip.seconds % 60).padStart(2, "0");
  const watch = "https://www.youtube.com/watch?v=" + clip.id;
  const siteVideo = clip.siteVideo ? ` data-video-src="${escape(clip.siteVideo)}"` : "";
  const play = lang === "es" ? "Reproducir" : "Play";
  const youtube = lang === "es" ? "Ver en YouTube" : "Watch on YouTube";
  let highlightLink = "";
  if (clip.shortId) {
    if (!/^[\w-]{11}$/.test(clip.shortId)) throw new Error("Invalid Short ID for " + clip.poster);
    const label = lang === "es" ? "Ver el resumen" : "Watch the highlight";
    highlightLink = ` · <a href="https://www.youtube.com/shorts/${clip.shortId}">${label}<span class="whale-sr"> · ${escape(title)}</span></a>`;
  }
  return `          <figure class="whale-film${clip.width < clip.height ? " whale-film-portrait" : ""}">
            <div class="whale-film-screen">
              <a class="whale-poster" href="${watch}"${siteVideo} aria-label="${play} · ${escape(title)} (${duration})">
                <img src="/images/whales/${clip.poster}" width="${clip.width}" height="${clip.height}" alt="${escape(alt)}" loading="lazy" decoding="async">
                <span class="whale-play-label" aria-hidden="true">${duration}</span>
              </a>
            </div>
            <figcaption>
              <h3>${escape(title)}</h3>
              <p>${escape(caption)}</p>
              <a href="${watch}">${youtube}<span class="whale-sr"> · ${escape(title)}</span></a>${highlightLink}
            </figcaption>
          </figure>`;
}

for (const [lang, path] of [["en", "whale-watching-el-salvador.html"], ["es", "es/ballenas-los-cobanos.html"]]) {
  const url = new URL(path, root);
  const previous = await readFile(url, "utf8");
  const begin = previous.indexOf(start);
  const finish = previous.indexOf(end, begin + start.length);
  if (begin === -1 || finish === -1) throw new Error("Missing whale gallery markers in " + path);
  const cards = clips.map(clip => card(clip, lang)).join("\n");
  const html = previous.slice(0, begin) + start + "\n" + cards + "\n          " + previous.slice(finish);
  if (html === previous) continue;
  if (check) throw new Error("Refresh " + path + " with npm run gallery");
  await writeFile(url, html);
}
