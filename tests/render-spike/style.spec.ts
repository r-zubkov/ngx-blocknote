import { expect, test } from "../playwright-fixture";

test("renders and round-trips Angular marks while preserving selection", async ({
  page,
}) => {
  await page.goto("/?style");
  const editable = page.locator("ngx-blocknote [contenteditable=true]");
  const flag = editable.locator('[data-flag="true"]');
  const tone = editable.locator('[data-tone="warning"]');
  const liveViews = page.getByTestId("live-style-views");
  const selectedText = () =>
    page.evaluate(() => window.getSelection()?.toString());

  await expect(editable).toHaveText("before styled after");
  await editable.evaluate((element) => {
    const text = element.querySelector("p")?.firstChild;
    if (!text) throw new Error("Missing editor text");
    const range = document.createRange();
    range.setStart(text, 7);
    range.setEnd(text, 13);
    (element as HTMLElement).focus();
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  });
  await expect.poll(selectedText).toBe("styled");
  await page.getByRole("button", { name: "Apply styles" }).click();
  await expect(flag).toHaveText("styled");
  await expect(tone).toHaveText("styled");
  await expect.poll(selectedText).toBe("styled");
  await expect(liveViews).toHaveText("2");

  const clipboardHTML = await editable.evaluate((element) => {
    const clipboardData = new DataTransfer();
    element.dispatchEvent(
      new ClipboardEvent("copy", {
        bubbles: true,
        cancelable: true,
        clipboardData,
      }),
    );
    return clipboardData.getData("text/html");
  });
  expect(clipboardHTML).toContain('data-exported-tone="warning"');
  await page.getByRole("button", { name: "Remove styles" }).click();
  await expect(liveViews).toHaveText("0");
  await expect.poll(selectedText).toBe("styled");

  await editable.evaluate((element, html) => {
    const clipboardData = new DataTransfer();
    // Exercise the custom parser using an external element without BlockNote metadata.
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const mark = parsed.querySelector("[data-exported-tone]");
    mark?.removeAttribute("data-style-type");
    mark?.removeAttribute("data-value");
    clipboardData.setData("text/html", parsed.body.innerHTML);
    element.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData,
      }),
    );
  }, clipboardHTML);
  await expect(editable).toHaveText("before styled after");
  await expect(flag).toHaveText("styled");
  await expect(tone).toHaveText("styled");
  await page.getByRole("button", { name: "Round-trip HTML" }).click();
  await expect(page.getByTestId("style-export")).toContainText(
    'data-exported-tone="warning"',
  );
  await expect(page.getByTestId("external-style-views")).toHaveText("0");
  const toggle = page.getByRole("button", { name: "Toggle host" });
  await toggle.click();
  await expect(liveViews).toHaveText("0");
  await toggle.click();
  await expect(liveViews).toHaveText("2");
});
