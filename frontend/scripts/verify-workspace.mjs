// Deterministic UI regression test; API responses are fixtures, not an LLM/backend integration test.
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href
    : "playwright"
);
const root = resolve("frontend/dist");
const artifacts = resolve(".taste-skill/workspace-qa");
await mkdir(artifacts, { recursive: true });
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    const file = pathname.includes(".")
      ? resolve(root, "." + pathname)
      : resolve(root, "index.html");
    if (!file.startsWith(root)) {
      res.writeHead(403).end();
      return;
    }
    const data = await readFile(file);
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".woff2": "font/woff2",
        ".svg": "image/svg+xml",
      }[extname(file)] || "application/octet-stream",
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
let signedIn = true;
let failCourses = false;
const courses = [
  {
    id: "course-1",
    name: "Cloud computing",
    description: "",
    created_at: "2026-11-01T12:00:00Z",
  },
];
const result = {
  title: "Cloud essentials",
  important_topics: ["Elasticity", "Shared infrastructure"],
  summary: [
    "Cloud resources can scale with demand.",
    "Shared infrastructure serves multiple users.",
  ],
  quiz: [
    {
      question: "What is elasticity?",
      topic: "Cloud",
      answer: "Scaling with demand",
      correct_option: "Scaling with demand",
      options: ["Fixed capacity", "Scaling with demand"],
    },
  ],
  study_plan: [
    {
      day: 1,
      focus: "Core concepts",
      tasks: ["Review elasticity and explain it in your own words."],
    },
  ],
};
let tasks = [
  {
    id: "task-1",
    title: "Cloud essentials",
    course_id: "course-1",
    prompt: "Prepare for the exam",
    provider: "free",
    summary_point_count: 2,
    quiz_question_count: 1,
    study_day_count: 1,
    requested_image_count: 0,
    source_type: "text",
    source_name: null,
    status: "completed",
    progress: 100,
    result,
    error: null,
    created_at: "2026-11-18T12:00:00Z",
    updated_at: "2026-11-18T12:00:00Z",
  },
];
await page.route("**/api/**", async (route) => {
  const req = route.request(),
    path = new URL(req.url()).pathname,
    method = req.method();
  if (method === "OPTIONS")
    return route.fulfill({
      status: 204,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
      },
    });
  let body,
    status = 200;
  if (failCourses && path.endsWith("/courses")) {
    return route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ detail: "Workspace temporarily unavailable" }),
    });
  }
  if (path.endsWith("/materials")) body=[];
  else if (path.endsWith("/quizzes")) body = [];
  else if (path.includes("/quizzes/")) body = {number:1,latest:1,question_ids:["q1"],answers:method==="PUT"?{q1:{selection:1,correct:true,correct_index:1}}:{}};
  else if (path.endsWith("/auth/me")) {
    body = signedIn
      ? { id: "user-1", name: "Alex Student", email: "alex@example.test" }
      : { detail: "Not authenticated" };
    status = signedIn ? 200 : 401;
  } else if (path.endsWith("/auth/logout")) {
    signedIn = false;
    status = 204;
  } else if (path.endsWith("/auth/login")) {
    signedIn = true;
    body = { id: "user-1", name: "Alex Student", email: "alex@example.test" };
  } else if (path.endsWith("/courses")) {
    if (method === "POST") {
      body = {
        ...req.postDataJSON(),
        id: "course-2",
        created_at: new Date().toISOString(),
      };
      courses.push(body);
    } else body = courses;
  } else if (method === "DELETE") {
    tasks = tasks.filter((t) => !path.endsWith(t.id));
    status = 204;
  } else if (path.endsWith("/study-tasks")) {
    if (method === "POST") {
      body = {
        ...tasks[0],
        ...req.postDataJSON(),
        id: "task-2",
        status: "pending",
        progress: 0,
        result: null,
      };
      tasks.unshift(body);
    } else body = tasks;
  } else {
    const task = tasks.find((t) => path.endsWith(t.id));
    if (task?.status === "pending")
      Object.assign(task, { status: "completed", progress: 100, result });
    body = task;
  }
  await route.fulfill({
    status,
    contentType: "application/json",
    body: status === 204 ? "" : JSON.stringify(body),
  });
});
const base = `http://127.0.0.1:${server.address().port}`;
try {
  await page.goto(base + "/workspace");
  await page
    .getByRole("heading", { name: "Make room for your next idea, Alex." })
    .waitFor();
  await page.locator("#package-title").fill("Draft survives navigation");
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `Studio overflow ${width}`,
    );
    await page.screenshot({
      path: `${artifacts}/studio-${width}.png`,
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "My library" }).click();
  await page.getByRole("textbox", { name: "Search packages" }).fill("missing");
  await page.getByText("No matching packages").waitFor();
  await page.getByRole("textbox", { name: "Search packages" }).fill("");
  await page
    .getByRole("button", { name: "Open Cloud essentials", exact: true })
    .click();
  await page.getByRole("tab", { name: "Quiz", exact: true }).click();
  await page.getByRole("button", { name: "Scaling with demand" }).click();
  await page.locator(".feedback.correct-text").waitFor();
  await page.getByRole("tab", { name: "Study Plan", exact: true }).click();
  await page
    .getByText("Review elasticity and explain it in your own words.")
    .waitFor();
  await page.reload();
  await page
    .getByRole("heading", { name: "Cloud essentials", exact: true })
    .waitFor();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `Reader overflow ${width}`,
    );
    await page.screenshot({
      path: `${artifacts}/reader-${width}.png`,
      fullPage: true,
    });
  }
  await page.getByRole("button", { name: "Courses", exact: true }).click();
  await page.getByLabel("Start a new course").fill("Distributed systems");
  await page.getByRole("button", { name: "Add course", exact: true }).click();
  await page.getByRole("heading", { name: "Distributed systems" }).waitFor();
  await page.getByRole("button", { name: "Study studio", exact: true }).click();
  // Reload intentionally resets the draft; view changes within the mounted workspace must preserve it.
  await page.locator("#package-title").fill("Persistent draft");
  await page.getByRole("button", { name: "Courses", exact: true }).click();
  await page.getByRole("button", { name: "Study studio", exact: true }).click();
  assert.equal(
    await page.locator("#package-title").inputValue(),
    "Persistent draft",
  );
  // Switching source modes must not let the sample erase existing notes.
  await page.getByText("Paste text", {exact:true}).click();
  await page.locator("#material").fill("Personal study notes");
  await page.getByText("Upload a file", {exact:true}).click();
  assert.equal(await page.locator(".sample-button").count(),0);
  await page.getByText("Paste text", {exact:true}).click();
  assert.equal(await page.locator("#material").inputValue(),"Personal study notes");
  await page.locator("#material").clear();
  await page.getByRole("button", { name: /Try sample material/ }).click();
  await page.getByRole("button", { name: /Generate study package/ }).click();
  await page.getByText("Background agent active", { exact: true }).waitFor();
  await page
    .getByRole("tab", { name: "Summary", exact: true })
    .waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "My library" }).click();
  await page
    .getByRole("button", { name: "Delete Persistent draft", exact: true })
    .click();
  await page.getByRole("button", { name: "Keep package", exact: true }).click();
  assert.equal(tasks.length, 2);
  await page
    .getByRole("button", { name: "Delete Persistent draft", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Delete package", exact: true })
    .click();
  await page.waitForFunction(
    () => !document.querySelector('[aria-label="Delete Persistent draft"]'),
  );
  assert.equal(tasks.length, 1);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.goto(base + "/workspace");
  await page.getByLabel("Email address").waitFor();
  assert(page.url().includes("/login"));
  await page.getByLabel("Email address").fill("alex@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("valid-test-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page
    .getByRole("heading", { name: "Make room for your next idea, Alex." })
    .waitFor();
  failCourses = true;
  await page.reload();
  await page
    .getByText("Workspace temporarily unavailable", { exact: true })
    .waitFor();
  failCourses = false;
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await page.locator(".console-error").waitFor({ state: "hidden" });
  tasks = [];
  await page.reload();
  await page.getByRole("button", { name: "My library" }).click();
  await page
    .getByRole("heading", { name: "Your library starts here" })
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS: responsive studio/reader, search, quiz, plan, package deep link, course creation, draft retention, generation/polling, delete confirmation, sign-out and route guard. API fixtures used.",
  );
} finally {
  await browser.close();
  server.close();
}
