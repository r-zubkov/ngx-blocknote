import { defaultBlockSpecs, type Block } from "@blocknote/core";
import { expect, test } from "../playwright-fixture";

test("hydrates the server mount element and mounts one editor", async ({
  page,
}) => {
  await page.addInitScript(() => {
    // Store the SSR node before the deferred Angular scripts execute.
    const observer = new MutationObserver(() => {
      const mount = document.querySelector(".ngx-blocknote-mount");
      if (mount) {
        Reflect.set(window, "serverMount", mount);
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });

  const response = await page.goto("/hydration");
  expect(response?.ok()).toBe(true);
  const html = await response?.text();
  expect(html).toMatch(/<render-spike-root[^>]*\bngh="/);
  expect(html).toContain('class="ngx-blocknote-mount"></div>');
  expect(html).not.toContain("bn-editor");
  const mount = page.locator(".ngx-blocknote-mount");
  const editor = page.locator("ngx-blocknote .bn-editor");
  await expect(editor).toHaveText("Hydrated editor");
  await expect(editor).toHaveCount(1);
  expect(
    await mount.evaluate(
      (element) => Reflect.get(window, "serverMount") === element,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Make read-only" }).click();
  await expect(editor).toHaveAttribute("contenteditable", "false");
  await expect(page.getByTestId("mount-count")).toHaveText("1");
});

test("resolves the nearest editor and follows its input on swap", async ({
  page,
}) => {
  await page.goto("/?editor-host&nested");

  const outer = page.getByTestId("outer-context");
  const inner = page.getByTestId("inner-context");
  await expect(outer).toHaveText("original");
  await expect(inner).toHaveText("nested");

  await page.getByRole("button", { name: "Use alternate" }).click();
  await expect(outer).toHaveText("alternate");
  await expect(inner).toHaveText("nested");
});

test("a mounted toolbar follows the active store and keeps its fixed store", async ({
  page,
}) => {
  await page.goto("/?editor-host&toolbar");
  const toolbar = page.getByRole("toolbar", { name: "Formatting" });
  const fixed = toolbar.getByTestId("fixed");
  const active = toolbar.getByTestId("active");
  await expect(fixed).toHaveText("original: false");
  await expect(active).toHaveText("false");
  const initialToolbar = await toolbar.elementHandle();

  await page.getByRole("button", { name: "Use alternate" }).click();
  await expect(fixed).toHaveText("alternate: false");
  await expect(active).toHaveText("false");
  await page.getByRole("button", { name: "Show original formatting" }).click();
  await expect(fixed).toHaveText("alternate: true");
  await expect(active).toHaveText("false");
  await page.getByRole("button", { name: "Show alternate formatting" }).click();
  await expect(active).toHaveText("true");

  await page.getByRole("button", { name: "Use original" }).click();
  await expect(fixed).toHaveText("original: true");
  await expect(active).toHaveText("true");
  expect(await initialToolbar.evaluate((element) => element.isConnected)).toBe(
    true,
  );
});

test("emits editor events and unsubscribes on swap and destroy", async ({
  page,
}) => {
  await page.goto("/?editor-host");

  const editor = page.locator("ngx-blocknote .bn-editor");
  const events = page.getByTestId("events");
  const swap = page.getByRole("button", { name: "Use alternate" });
  await expect(events).toHaveAttribute("data-original-listeners", "3");
  await editor.focus();
  await expect(events).toHaveAttribute("data-focus", "true:focus");
  await page.keyboard.press("End");
  await expect(events).toHaveAttribute("data-selection", /^[1-9]\d*$/);
  await page.keyboard.type("!");
  await expect(events).toHaveAttribute("data-content", "1");
  await expect(events).toHaveAttribute("data-changes", "update:paragraph");
  await swap.focus();
  await expect(events).toHaveAttribute("data-focus", "false:blur");

  await swap.click();
  await expect(editor).toHaveText("Alternate content");
  await expect(events).toHaveAttribute("data-original-listeners", "0");
  await expect(events).toHaveAttribute("data-alternate-listeners", "3");
  await page.getByRole("button", { name: "Edit original" }).click();
  await expect(events).toHaveAttribute("data-content", "1");
  await editor.focus();
  await expect(events).toHaveAttribute("data-focus", "true:focus");

  await page.getByRole("button", { name: "Remove host" }).click();
  await expect(editor).toHaveCount(0);
  await expect(events).toHaveAttribute("data-alternate-listeners", "0");
});

test("unmounts the caller-owned editor and mounts it again in a fresh host", async ({
  page,
}) => {
  await page.goto("/?editor-host");

  const lifecycle = page.getByTestId("lifecycle");
  const host = page.locator("ngx-blocknote");
  const editor = host.locator('[contenteditable="true"]');
  await expect(editor).toHaveText("Caller-owned content");
  await expect(lifecycle).toHaveAttribute("data-mounts", "1");
  await expect(lifecycle).toHaveAttribute("data-unmounts", "0");

  await page.getByRole("button", { name: "Remove host" }).click();
  await expect(host).toHaveCount(0);
  await expect(lifecycle).toHaveAttribute("data-mounts", "1");
  await expect(lifecycle).toHaveAttribute("data-unmounts", "1");

  await page.getByRole("button", { name: "Restore host" }).click();
  await expect(editor).toHaveText("Caller-owned content");
  await expect(lifecycle).toHaveAttribute("data-mounts", "2");
  await expect(lifecycle).toHaveAttribute("data-unmounts", "1");

  await page.getByRole("button", { name: "Remove host" }).click();
  await expect(host).toHaveCount(0);
  await expect(lifecycle).toHaveAttribute("data-mounts", "2");
  await expect(lifecycle).toHaveAttribute("data-unmounts", "2");
});

test("renders every default block and preserves a table edit on remount", async ({
  page,
}) => {
  await page.goto("/?editor-host&default-blocks");

  const host = page.locator("ngx-blocknote");
  const editor = host.locator(".bn-editor");
  const blocks = editor.locator("[data-content-type]");
  const document = page.getByTestId("document");
  await expect(editor).toBeVisible();
  const original = await document.innerText();
  const originalBlocks = JSON.parse(original) as Block[];
  const types = originalBlocks.map((block) => block.type);
  expect([...types].sort()).toEqual(Object.keys(defaultBlockSpecs).sort());

  const expectRenderedBlocks = async () => {
    await expect(blocks).toHaveCount(types.length);
    for (const [index, type] of types.entries()) {
      const block = blocks.nth(index);
      await expect(block).toHaveAttribute("data-content-type", type);
      await expect(block).toBeVisible();
    }
    await expect(
      editor.getByRole("heading", { name: "Mixed document" }),
    ).toBeVisible();
  };

  await expectRenderedBlocks();
  const cell = editor.getByRole("cell", { name: "Right", exact: true });
  const editedCell = editor.getByRole("cell", { name: "Right!", exact: true });
  await cell.click();
  await page.keyboard.press("End");
  await page.keyboard.type("!");
  await expect(editedCell).toBeVisible();
  await expect(page.getByTestId("last-change")).toHaveText("update:table");

  const edited = await document.innerText();
  const editedBlocks = JSON.parse(edited) as Block[];
  expect(edited).not.toEqual(original);
  expect(editedBlocks.map(({ type }) => type)).toEqual(types);
  expect(editedBlocks.filter(({ type }) => type !== "table")).toEqual(
    originalBlocks.filter(({ type }) => type !== "table"),
  );

  await page.getByRole("button", { name: "Remove host" }).click();
  await expect(host).toHaveCount(0);
  await expect(document).toHaveText(edited);

  await page.getByRole("button", { name: "Restore host" }).click();
  await expectRenderedBlocks();
  await expect(editedCell).toBeVisible();
  await expect(document).toHaveText(edited);
});

test("swaps editors and updates editable state without remounting", async ({
  page,
}) => {
  await page.goto("/?editor-host");

  const host = page.locator("ngx-blocknote");
  const editor = host.locator(".bn-editor");
  const lifecycle = page.getByTestId("lifecycle");
  const swap = page.getByRole("button", { name: "Use alternate" });
  const release = page.getByRole("button", { name: "Release editable" });
  await expect(editor).toHaveText("Caller-owned content");
  const originalContent = await editor
    .getByText("Caller-owned content")
    .elementHandle();

  await swap.click();
  const swapOrder = "mount-original unmount-original mount-alternate";
  await expect(lifecycle).toHaveAttribute("data-order", swapOrder);
  await expect(editor).toHaveCount(1);
  await expect(editor).toHaveText("Alternate content");
  expect(await originalContent.evaluate((element) => element.isConnected)).toBe(
    false,
  );
  await expect(swap).toBeFocused();
  await expect(editor).toHaveAttribute("contenteditable", "false");
  await expect(editor).toHaveAttribute("tabindex", "0");

  await page.getByRole("button", { name: "Edit original" }).click();
  await expect(editor).toHaveText("Alternate content");
  await swap.click();
  await page.getByRole("button", { name: "Enable editing" }).click();
  await expect(editor).toHaveAttribute("contenteditable", "true");
  await expect(editor).toHaveAttribute("tabindex", "0");
  await release.focus();
  await page.keyboard.press("Tab");
  await expect(editor).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.type("!");
  await expect(editor).toHaveText("Alternate content!");

  await page
    .getByRole("button", { name: "Disable editing" })
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(editor).toHaveAttribute("contenteditable", "false");
  await expect(editor).toHaveAttribute("tabindex", "0");
  await expect(editor).toBeFocused();
  await release.click();
  await expect(editor).toHaveAttribute("contenteditable", "false");
  await page.keyboard.press("Tab");
  await expect(editor).toBeFocused();
  await page.keyboard.type("?");
  await expect(editor).toHaveText("Alternate content!");
  await expect(lifecycle).toHaveAttribute("data-order", swapOrder);

  await page.getByRole("button", { name: "Remove host" }).click();
  await expect(host).toHaveCount(0);
  await expect(lifecycle).toHaveAttribute(
    "data-order",
    `${swapOrder} unmount-alternate`,
  );
});
