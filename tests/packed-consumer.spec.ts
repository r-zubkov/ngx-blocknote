import { resolve, sep } from "node:path";
import { expect, test } from "./playwright-fixture";

test("the packed quick start edits, emits changes, and switches to read-only", async ({
  page,
}) => {
  const buildDirectory = process.env["PACKED_CONSUMER_BROWSER_DIR"];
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
