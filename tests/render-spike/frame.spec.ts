import { expect, test } from "../playwright-fixture";

test("edits, moves, serializes, and destroys blocks in Angular frames", async ({
  page,
}) => {
  await page.goto("/?frame");
  const layout = page.locator(
    '[data-node-type="angularLayout"][data-id="layout"]',
  );
  const layoutSlot = layout.locator("[data-layout-children][data-frame-slot]");
  const frame = layoutSlot.locator(
    '[data-node-type="blockContainer"][data-id="framed"]',
  );
  const frameSlot = frame.locator("[data-frame-slot]");
  const title = frameSlot.locator("[data-content-dom]");
  const paragraphs = frameSlot.locator('[data-content-type="paragraph"]');
  const liveViews = page.getByTestId("live-views");
  await expect(liveViews).toHaveText("3");
  await expect(title).toHaveText("Title");
  await expect(paragraphs).toHaveText(["First", "Second"]);
  await expect(frame.locator("header")).toHaveJSProperty(
    "isContentEditable",
    false,
  );
  await expect(paragraphs.first()).toHaveJSProperty("isContentEditable", true);

  await paragraphs.first().click();
  await page.keyboard.press("End");
  await page.keyboard.insertText("!");
  await expect(paragraphs).toHaveText(["First!", "Second"]);
  await page.getByRole("button", { name: "Move second" }).click();
  await expect(paragraphs).toHaveText(["Second", "First!"]);

  await layout.getByRole("button", { name: "Layout", exact: true }).click();
  await expect(layout).toHaveAttribute("data-label", "Updated layout");
  await page.getByRole("button", { name: "Update frame" }).click();
  await expect(frame.locator("header")).toHaveText("Updated frame");

  const toggleEditing = page.getByRole("button", { name: "Toggle editing" });
  await toggleEditing.click();
  await expect(title).toHaveJSProperty("isContentEditable", false);
  await expect(paragraphs.first()).toHaveJSProperty("isContentEditable", false);
  await toggleEditing.click();
  await expect(title).toHaveJSProperty("isContentEditable", true);

  await page.getByRole("button", { name: "Export" }).click();
  await expect(page.getByTestId("exported")).toContainText("First!");
  await expect(page.getByTestId("exported")).toContainText("Updated frame");
  await expect(page.getByTestId("external-views")).toHaveText("0");

  const toggleHost = page.getByRole("button", { name: "Toggle host" });
  await toggleHost.click();
  await expect(liveViews).toHaveText("0");
  await toggleHost.click();
  await expect(liveViews).toHaveText("3");
  await expect(paragraphs).toHaveText(["Second", "First!"]);
  await page.getByRole("button", { name: "Remove layout" }).click();
  await expect(layout).toHaveCount(0);
  await expect(liveViews).toHaveText("0");
});
