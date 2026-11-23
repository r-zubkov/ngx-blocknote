import { expect, test } from "@playwright/test";

test("creates, updates, exports, and destroys a synchronous Angular block view", async ({
  page,
}) => {
  const browserErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      browserErrors.push(message.text());
    }
  });
  page.on("pageerror", (error) => browserErrors.push(error.message));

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

  await page.getByRole("button", { name: "Update" }).click();
  await expect(block).toHaveAttribute("data-tone", "warning");
  await expect(block).toHaveAttribute("data-instance", instanceId!);
  await expect(metrics).toHaveAttribute("data-live-updated", "1");

  await page.getByRole("button", { name: "Export" }).click();
  const externalHTML = page.getByTestId("external-html");
  await expect(externalHTML).toContainText('data-render-mode="external"');
  await expect(externalHTML).toContainText("Angular content");
  await expect(metrics).toHaveAttribute("data-external-created", "1");
  await expect(metrics).toHaveAttribute("data-external-destroyed", "1");

  await page.getByRole("button", { name: "Remove" }).click();
  await expect(block).toHaveCount(0);
  await expect(metrics).toHaveAttribute("data-live-created", "1");
  await expect(metrics).toHaveAttribute("data-live-destroyed", "1");
  expect(browserErrors).toEqual([]);
});
