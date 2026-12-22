import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
const browser = await chromium.launch();
const baseURL = "http://127.0.0.1:4179";
const email = randomUUID() + "@example.org",
  password = randomUUID();
const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
async function account(register) {
  await page.goto(register ? "/register" : "/login");
  if (register) await page.locator("#auth-name").fill("Test Student");
  await page.locator("#auth-email").fill(email);
  await page.locator("#auth-password").fill(password);
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL("**/workspace**");
}
try {
  await account(true);
  await page.locator("#package-title").fill("Operating Systems");
  await page.locator('input[type="file"]').setInputFiles({
    name: "lecture.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "The kernel manages memory and processes. Scheduling controls access to processor time. Round robin assigns each process a time slice. Virtual memory maps logical addresses to physical frames.",
    ),
  });
  await page.locator(".output-settings summary").click();
  await page.locator('input[value="offline"]').check();
  await page.getByRole("button", { name: "Generate study package" }).click();
  await page.getByRole("tab", { name: "Quiz", exact: true }).click();
  const id = page.url().split("#package/")[1];
  const api = "/api/quizzes/" + id;
  const quiz = await (await context.request.get(api)).json();
  const target = api + "/attempts/1/answers/" + quiz.question_ids[0];
  const submit = () =>
    context.request.put(target, {
      headers: { "X-Study-Request": "1" },
      data: { selection: 0 },
    });
  const answer = page.locator(".quiz-option").first();
  await answer.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".feedback")).toHaveCount(1);
  for (const res of await Promise.all([submit(), submit()]))
    expect(Object.keys((await res.json()).answers)).toHaveLength(1);
  await page.reload();
  await page.getByRole("tab", { name: "Quiz", exact: true }).click();
  await expect(page.locator(".feedback")).toHaveCount(1);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/workspace"));
  await account(false);
  // The saved first answer must remain reachable, and resume must skip it.
  await page.getByRole("button", {name:"Question 1, answered",exact:true}).click();
  await expect(page.locator(".quiz-card").first()).toBeFocused();
  await page.getByRole("button", {name:"Study studio",exact:true}).click();
  await page.getByRole("link", { name: /Continue studying/ }).click();
  await expect(page.locator(".quiz-card").nth(1)).toBeFocused();
  await expect(page.locator(".feedback")).toHaveCount(1);
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator(".quiz-progress").scrollIntoViewIfNeeded();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    await page.screenshot({ path: ".taste-skill/history-" + width + ".png" });
  }
  const scan = await new AxeBuilder({ page })
    .include("#result-panel-quiz")
    .analyze();
  expect(
    scan.violations
      .filter((v) => ["serious", "critical"].includes(v.impact))
      .map((v) => v.id),
  ).toEqual([]);
  await page.getByText("Start retry").click();
  await answer.click();
  await expect(page.locator(".feedback")).toHaveCount(1);
  await page.getByText("Previous attempt").click();
  await expect(page.locator(".quiz-progress")).toContainText("Attempt 1");
  const other = await browser.newContext({ baseURL });
  expect(
    (
      await other.request.post("/api/auth/register", {
        headers: { "X-Study-Request": "1" },
        data: {
          email: randomUUID() + "@example.org",
          password,
          name: "Second student",
        },
      })
    ).status(),
  ).toBe(201);
  expect((await other.request.get(api)).status()).toBe(404);
  expect(
    (
      await other.request.put(target, {
        headers: { "X-Study-Request": "1" },
        data: { selection: 0 },
      })
    ).status(),
  ).toBe(404);
  const source = await browser.newPage();
  await source.setContent(
    "<p>Virtual memory maps logical addresses to physical frames.</p>".repeat(
      235,
    ),
  );
  const first = await source.pdf();
  await source.setContent(
    '<p style="break-after:page">Scheduling</p><p>The cobalt scheduler uses a quantum of 37 milliseconds.</p>',
  );
  const second = await source.pdf();
  await source.close();
  await page.getByRole("button", { name: "Courses", exact: true }).click();
  await page.locator("#new-course").fill("Operating Systems");
  await page.getByRole("button", { name: "Add course" }).click();
  await page.getByRole("button", { name: "Study studio" }).click();
  await page.locator("#package-title").fill("Lecture review");
  await page.locator("#output-language").selectOption("sq");
  await page.locator(".course-materials input[type=file]").setInputFiles([
    { name: "memory.pdf", mimeType: "application/pdf", buffer: first },
    { name: "schedule.pdf", mimeType: "application/pdf", buffer: second },
  ]);
  await expect(page.locator(".course-file")).toHaveCount(2, { timeout: 15000 });
  if (!(await page.locator(".output-settings").evaluate((el) => el.open)))
    await page.locator(".output-settings summary").click();
  await page.locator("#learning-goal").fill("cobalt scheduler quantum");
  await page.locator('input[value="offline"]').check();
  await page.getByRole("button", { name: "Generate study package" }).click();
  await page.getByRole("tab", { name: "Summary", exact: true }).click();
  const link = page
    .getByRole("link", { name: /schedule.pdf v1, page 2/ })
    .first();
  await expect(link).toHaveAttribute("href", /pages\/2#page=2$/);
  const href = await link.getAttribute("href");
  expect((await context.request.get(href)).headers()["content-type"]).toBe(
    "application/pdf",
  );
  expect((await other.request.get(href)).status()).toBe(404);
  await page.getByRole("tab", {name:"Quiz", exact:true}).click();
  await expect(page.locator(".quiz-card h4").first()).toContainText("shpjegon tem\u00ebn");
  console.log("PASS: multi-PDF upload, Albanian practice and page-two evidence");
  expect(errors).toEqual([]);
  console.log(
    "PASS: upload, practice, replay, reload, login, review, isolation and accessibility",
  );
} finally {
  await browser.close();
}
