import { resolve, sep } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./playwright-fixture";

async function openPackedApp(page: Page, buildDirectory: string | undefined) {
  if (!buildDirectory) {
    throw new Error("Run the packed consumer through pnpm pack:check.");
  }

  const origin = "http://packed-consumer.test";
  await page.route(`${origin}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    const path = resolve(
      buildDirectory,
      pathname === "/" ? "index.html" : pathname.slice(1),
    );
    if (!path.startsWith(`${buildDirectory}${sep}`)) {
      await route.abort();
      return;
    }
    await route.fulfill({ path });
  });
  await page.goto(origin);
}

test("the README quick start opens an editable editor", async ({ page }) => {
  await openPackedApp(page, process.env["PACKED_QUICK_START_BROWSER_DIR"]);

  const editor = page.getByRole("textbox");
  await expect(editor).toHaveText("Hello BlockNote");
  await editor.press("End");
  await page.keyboard.type("!");
  await expect(editor).toHaveText("Hello BlockNote!");
});

test(
  "the packed editor example emits changes and switches to read-only",
  { tag: "@basic-edit" },
  async ({ page }) => {
    await openPackedApp(page, process.env["PACKED_CONSUMER_BROWSER_DIR"]);

    const editor = page.locator("ngx-blocknote .bn-editor");
    const lastChange = page
      .getByRole("status")
      .filter({ hasText: /^Last change:/ });
    await expect(editor).toHaveAttribute("contenteditable", "true");
    await expect(editor).toHaveText("Hello BlockNote");
    await expect(lastChange).toHaveText("Last change: none");

    await editor.press("End");
    await page.keyboard.type("!");
    await expect(editor).toHaveText("Hello BlockNote!");
    await expect(lastChange).toHaveText("Last change: update");
    await expect(
      page.getByText("Editor focused: true", { exact: true }),
    ).toBeVisible();

    await editor.press("Shift+ArrowLeft");
    await expect(
      page.getByText("Cursor block: paragraph", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Formatting toolbar requested: true", { exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Switch to read-only" }).click();
    await expect(editor).toHaveAttribute("contenteditable", "false");
    await editor.press("End");
    await expect(editor).toBeFocused();
    await page.keyboard.type("?");
    await expect(editor).toHaveText("Hello BlockNote!");

    await page.getByRole("button", { name: "Enable editing" }).click();
    await expect(editor).toHaveAttribute("contenteditable", "true");
    await expect(editor).toHaveText("Hello BlockNote!");
  },
);

test("the packed custom schema hydrates and releases views on route teardown", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const mount = document.querySelector(".ngx-blocknote-mount");
      if (mount) {
        Reflect.set(window, "serverMount", mount);
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await openPackedApp(page, process.env["PACKED_CUSTOM_SCHEMA_BROWSER_DIR"]);

  const mount = page.locator(".ngx-blocknote-mount");
  const editor = page.getByRole("textbox");
  const alert = editor
    .getByRole("region", { name: "Grouped blocks" })
    .locator('aside[data-alert="warning"]');
  const countViews = page.getByRole("button", { name: "Count attached views" });
  const count = page
    .getByRole("status")
    .filter({ hasText: /^Attached views:/ });

  for (let visit = 0; visit < 10; visit++) {
    if (visit > 0) {
      await page.getByRole("link", { name: "Editor" }).click();
    }
    await expect(editor).toHaveCount(1);
    await expect(alert.locator('mark[data-emphasis="urgent"]')).toHaveText(
      "Review",
    );
    await expect(alert.getByText("@Ada", { exact: true })).toBeVisible();
    if (visit === 0) {
      expect(
        await mount.evaluate((element) => {
          const reused = Reflect.get(window, "serverMount") === element;
          Reflect.deleteProperty(window, "serverMount");
          return reused;
        }),
      ).toBe(true);
    }
    await countViews.click();
    await expect(count).toHaveText("Attached views: 5");

    await page.getByRole("link", { name: "Home" }).click();
    await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();
    await expect(editor).toHaveCount(0);
    await expect(mount).toHaveCount(0);
    await countViews.click();
    await expect(count).toHaveText("Attached views: 1");
  }
});

test("typing in the packed editor does not check the unrelated app shell", async ({
  page,
}) => {
  await openPackedApp(page, process.env["PACKED_CUSTOM_SCHEMA_BROWSER_DIR"]);

  const app = page.locator("app-root");
  const content = page
    .getByRole("textbox")
    .locator('aside[data-alert="warning"] > div[data-content-dom]');
  await expect(content).toHaveText("Review with @Ada");

  // An Angular-handled click verifies the probe before measuring native typing.
  const beforeClick = Number(await app.getAttribute("data-shell-checks"));
  await page.getByRole("button", { name: "Count attached views" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: /^Attached views:/ }),
  ).toHaveText("Attached views: 5");
  await expect
    .poll(async () => Number(await app.getAttribute("data-shell-checks")))
    .toBeGreaterThan(beforeClick);

  // Let Angular's frame/timer scheduler flush between keys so batching cannot
  // hide a shell check scheduled by each individual edit.
  const settledShellChecks = () =>
    app.evaluate(async (element) => {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
      return Number(element.getAttribute("data-shell-checks"));
    });

  await content.click();
  await page.keyboard.press("End");
  const baseline = await settledShellChecks();
  let expected = "Review with @Ada";
  for (const letter of "budget") {
    await page.keyboard.type(letter);
    expected += letter;
    await expect(content).toHaveText(expected);
    expect(await settledShellChecks()).toBe(baseline);
  }
});
