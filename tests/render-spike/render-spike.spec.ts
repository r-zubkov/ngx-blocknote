import { expect, test } from "../playwright-fixture";

test("edits, copies, serializes, and destroys Angular blocks", async ({
  page,
}) => {
  await page.goto("/");

  const metrics = page.getByTestId("metrics");
  await expect(metrics).toHaveAttribute("data-ready", "true");
  await expect(metrics).toHaveAttribute("data-element-renderer-null", "true");

  await page.getByRole("button", { name: "Insert" }).click();
  const block = page.locator(".angular-spike[data-render-mode='live']");
  await expect(block).toHaveAttribute("data-tone", "info");
  await expect(block.locator("[data-content-dom]")).toContainText(
    "Angular content",
  );
  const instanceId = await block.getAttribute("data-instance");
  expect(instanceId).not.toBeNull();
  await expect(metrics).toHaveAttribute("data-live-created", "1");
  await expect(metrics).toHaveAttribute("data-live-destroyed", "0");
  await expect(page.locator("[data-badge]")).toHaveText("Badge");
  await expect(metrics).toHaveAttribute("data-badges", "1");

  await page.getByRole("button", { name: "Update tone" }).click();
  await expect(block).toHaveAttribute("data-tone", "warning");
  await expect(block).toHaveAttribute("data-instance", instanceId!);
  await expect(metrics).toHaveAttribute("data-live-updated", "1");

  const content = block.locator("[data-content-dom]");
  await content.click();
  await page.keyboard.press("End");
  await page.keyboard.insertText("!");
  await expect(content).toHaveText("Angular content!");

  await page.getByRole("button", { name: "Export" }).click();
  const externalHTML = page.getByTestId("external-html");
  await expect(externalHTML).toContainText('data-render-mode="external"');
  await expect(externalHTML).toContainText("Angular content!");
  await expect(externalHTML).toContainText('data-exported-badge="Badge"');
  await expect(metrics).toHaveAttribute("data-external-created", "2");
  await expect(metrics).toHaveAttribute("data-external-destroyed", "2");

  const editor = page.locator(".bn-editor");
  await page.getByRole("button", { name: "Select blocks" }).click();
  const copiedHTML = await editor.evaluate((element) => {
    const clipboardData = new DataTransfer();
    element.dispatchEvent(
      new ClipboardEvent("copy", {
        clipboardData,
        bubbles: true,
        cancelable: true,
      }),
    );
    return {
      external: clipboardData.getData("text/html"),
      internal: clipboardData.getData("blocknote/html"),
    };
  });
  expect(copiedHTML.external).toContain("Angular content!");
  expect(copiedHTML.external).toContain('data-render-mode="external"');
  expect(copiedHTML.internal).toContain('data-content-type="angularAlert"');
  expect(copiedHTML.internal).toContain('data-content-type="angularBadge"');
  const snapshotCount = async () =>
    Number(await metrics.getAttribute("data-external-created"));
  await expect.poll(snapshotCount).toBeGreaterThan(2);
  await expect(metrics).toHaveAttribute(
    "data-external-destroyed",
    String(await snapshotCount()),
  );

  await page.getByRole("button", { name: "Remove" }).click();
  await expect(block).toHaveCount(0);
  await expect(metrics).toHaveAttribute("data-live-created", "1");
  await expect(metrics).toHaveAttribute("data-live-destroyed", "1");
  await expect(metrics).toHaveAttribute("data-badges", "0");
});
