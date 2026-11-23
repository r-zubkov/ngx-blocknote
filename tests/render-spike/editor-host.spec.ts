import { expect, test } from "../playwright-fixture";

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
  await expect(editor).toBeEditable();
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
