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
