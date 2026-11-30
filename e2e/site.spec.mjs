import { expect, test } from "@playwright/test";

test("primary booking flow is visible", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/Los Cóbanos Local Guide/i);
  await expect(page.locator("#hero-title")).toBeVisible();
  await expect(page.getByRole("link", { name: /Book with Victor|Reservar con Víctor/i }).first()).toBeVisible();
  await expect(page.locator(".stat-num", { hasText: "21,312" })).toBeVisible();

  const whatsappLinks = page.locator('a[href="https://wa.me/50364441869"]');
  await expect(whatsappLinks.first()).toBeVisible();
  await expect(page.locator('a[href="tel:+50364441869"]').first()).toBeVisible();
});

test("language switch exposes Spanish content and updates document language", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: /Cambiar a español/i }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { name: /Explora Los Cóbanos con Víctor/i })).toBeVisible();
  await expect(page.getByText(/Punto de encuentro/i).first()).toBeVisible();
});

test("wildlife resources and meeting point remain reachable", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /Snorkeling and whale-watching notes|Notas de snorkel/i })).toBeVisible();
  await expect(page.locator('a[href*="inaturalist.org/observations"]').first()).toBeVisible();
  expect(await page.locator('a[href*="inaturalist.org/observations"]').count()).toBeGreaterThanOrEqual(3);

  const mapSection = page.locator("#map");
  await mapSection.scrollIntoViewIfNeeded();
  await expect(page.locator("#map-title")).toBeVisible();
  await expect(mapSection.getByText("13.5254549, -89.8061826").first()).toBeVisible();
  await expect(mapSection.getByRole("link", { name: /Confirm with Victor|Confirmar con Víctor/i })).toBeVisible();
});

test("focused guides and spanish page are reachable", async ({ page }) => {
  await page.goto("/");

  const whatToDoLinks = page.locator('a[href="what-to-do-in-los-cobanos.html"]');
  await expect(whatToDoLinks.first()).toBeVisible();
  await whatToDoLinks.first().click();
  await expect(page).toHaveURL(/what-to-do-in-los-cobanos\.html$/);
  await expect(page.getByRole("heading", { name: /What actually makes Los Cóbanos worth the stop/i })).toBeVisible();

  await page.goto("/");
  const dayTripLinks = page.locator('a[href="los-cobanos-day-trip-from-san-salvador.html"]');
  await expect(dayTripLinks.first()).toBeVisible();
  await dayTripLinks.first().click();
  await expect(page).toHaveURL(/los-cobanos-day-trip-from-san-salvador\.html$/);
  await expect(page.getByRole("heading", { name: /Plan a Los Cóbanos Nature Day from San Salvador/i })).toBeVisible();

  await page.goto("/");
  const naturalHistoryLinks = page.locator('a[href="los-cobanos-natural-history.html"]');
  await expect(naturalHistoryLinks.first()).toBeVisible();
  await naturalHistoryLinks.first().click();
  await expect(page).toHaveURL(/los-cobanos-natural-history\.html$/);
  await expect(page.getByRole("heading", { name: /Why Los Cóbanos feels different/i })).toBeVisible();
  await page.getByRole("link", { name: /Reef ecology/i }).first().click();
  await expect(page).toHaveURL(/los-cobanos-reef-ecology\.html$/);
  await expect(page.getByRole("heading", { name: /Why the Los Cóbanos reef feels rougher, richer, and more real/i })).toBeVisible();

  await page.goto("/es/");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { name: /Explora Los Cóbanos con Víctor/i })).toBeVisible();
  await expect(page.getByRole("navigation", { name: /Principal/i }).getByRole("link", { name: "English" })).toBeVisible();
  await page.getByRole("link", { name: /Historia natural/i }).last().click();
  await expect(page).toHaveURL(/es\/historia-natural\.html$/);
  await expect(page.getByRole("heading", { name: /Por qué Los Cóbanos se siente distinto/i })).toBeVisible();
});

test("tour actions align within rows and translated layouts remain usable", async ({ page }) => {
  await page.goto("/");
  for (const language of ["en", "es"]) {
    await page.locator(`[data-set-lang="${language}"]`).click();
    const layout = await page.locator(".tour-card").evaluateAll(cards => cards.map(card => {
      const box = card.getBoundingClientRect();
      const button = card.querySelector(".btn").getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, actionBottom: button.bottom, actionWidth: button.width, width: box.width };
    }));
    for (let i = 0; i < layout.length; i++) {
      expect(layout[i].width).toBeGreaterThan(270);
      expect(layout[i].actionWidth).toBeGreaterThan(layout[i].width * 0.7);
      for (let j = i + 1; j < layout.length; j++) {
        if (Math.abs(layout[i].top - layout[j].top) < 2) expect(Math.abs(layout[i].actionBottom - layout[j].actionBottom)).toBeLessThan(2);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const coffee = page.locator(".gallery-item-context");
    await coffee.scrollIntoViewIfNeeded();
    await expect(coffee.locator("img")).toBeVisible();
    expect(await coffee.evaluate(card => card.scrollHeight <= card.clientHeight + 1)).toBe(true);
  }
});

test("whale posters open the matching player only when chosen", async ({ page }) => {
  const playerRequests = [];
  await page.route("https://www.youtube-nocookie.com/embed/**", route => {
    playerRequests.push(new URL(route.request().url()).pathname);
    return route.fulfill({ contentType: "text/html", body: "<title>Player</title>" });
  });
  for (const route of ["/whale-watching-el-salvador.html", "/es/ballenas-los-cobanos.html"]) {
    await page.goto(route + "#whale-videos");
    const gallery = page.locator("#whale-videos");
    const heading = gallery.locator("h2");
    const permalink = heading.getByRole("link");
    await expect(permalink).toHaveAttribute("href", "#whale-videos");
    await permalink.click();
    await expect(heading).toBeInViewport();
    const posters = gallery.locator("a.whale-poster");
    const first = posters.first();
    await expect(first).toBeVisible();
    await expect(gallery.locator("iframe, video")).toHaveCount(0);
    const links = await posters.evaluateAll(items => items.map(a => new URL(a.href).searchParams.get("v")));
    await first.focus();
    await first.press("Enter");
    const portrait = gallery.locator("video");
    await expect(portrait).toHaveAttribute("src", "/videos/whale-tail.mp4");
    await expect.poll(() => portrait.evaluate(v => v.videoWidth)).toBe(720);
    const bounds = await portrait.boundingBox();
    expect(bounds.width / bounds.height).toBeCloseTo(9 / 16, 2);
    await posters.first().click();
    await expect(gallery.locator("iframe")).toHaveCount(1);
    await expect(portrait).toHaveCount(0);
    await expect(gallery.locator("iframe")).toHaveAttribute("src", new RegExp("/embed/" + links[1] + "\\?"));
    await expect(gallery.locator("figure").first().locator("a.whale-poster")).toBeVisible();
    await expect.poll(() => [...playerRequests]).toEqual(["/embed/" + links[1]]);
    playerRequests.length = 0;
  }
});

test("the shared Spanish gallery URL opens at the gallery heading", async ({ page }) => {
  await page.goto("/es/whale-watching-el-salvador.html#whale-videos");
  await expect(page).toHaveURL(/\/es\/ballenas-los-cobanos\.html#whale-videos$/);
  await expect(page.locator("#whale-videos h2")).toBeInViewport();
});

test("the homepage feature opens the gallery in the visitor's language", async ({ page }) => {
  await page.goto("/");
  const feature = page.locator("#whale-films");
  await expect(feature.getByRole("link")).toHaveCount(1);
  await expect(feature.getByRole("link")).toHaveAttribute("href", "/whale-watching-el-salvador.html#whale-videos");
  await page.getByRole("button", { name: /Cambiar a español/i }).click();
  await expect(feature.getByRole("link")).toHaveCount(1);
  await expect(feature.getByRole("link")).toHaveAttribute("href", "/es/ballenas-los-cobanos.html#whale-videos");
  await page.goto("/es/");
  await page.locator("#whale-films").getByRole("link").click();
  await expect(page.locator("#whale-videos")).toBeInViewport();
  await expect(page.getByRole("heading", { name: "El coletazo" })).toBeVisible();
});
