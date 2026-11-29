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

test("the packed quick start edits, emits changes, and switches to read-only", async ({
  page,
}) => {
  await openPackedApp(page, process.env["PACKED_CONSUMER_BROWSER_DIR"]);

  const editor = page.getByRole("textbox");
  const lastChange = page.getByRole("status");
  await expect(editor).toHaveAttribute("contenteditable", "true");
  await expect(editor).toHaveText("Hello BlockNote");
  await expect(lastChange).toHaveText("Last change: none");

  await editor.press("End");
  await page.keyboard.type("!");
  await expect(editor).toHaveText("Hello BlockNote!");
  await expect(lastChange).toHaveText("Last change: update");

  await page.getByRole("button", { name: "Switch to read-only" }).click();
  await expect(editor).toHaveAttribute("contenteditable", "false");
  await editor.press("End");
  await expect(editor).toBeFocused();
  await page.keyboard.type("?");
  await expect(editor).toHaveText("Hello BlockNote!");

  await page.getByRole("button", { name: "Enable editing" }).click();
  await expect(editor).toHaveAttribute("contenteditable", "true");
  await expect(editor).toHaveText("Hello BlockNote!");
});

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
  const count = page.getByRole("status");

  for (let visit = 0; visit < 2; visit++) {
    await expect(editor).toHaveCount(1);
    await expect(alert.locator('mark[data-emphasis="urgent"]')).toHaveText(
      "Review",
    );
    await expect(alert.getByText("@Ada", { exact: true })).toBeVisible();
    expect(
      await mount.evaluate(
        (element) => Reflect.get(window, "serverMount") === element,
      ),
    ).toBe(visit === 0);
    await countViews.click();
    await expect(count).toHaveText("Attached views: 5");

    await page.getByRole("link", { name: "Home" }).click();
    await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();
    await expect(editor).toHaveCount(0);
    await countViews.click();
    await expect(count).toHaveText("Attached views: 1");

    if (visit === 0) {
      await page.getByRole("link", { name: "Editor" }).click();
    }
  }
});
