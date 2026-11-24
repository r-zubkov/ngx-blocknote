import { expect, test } from "../playwright-fixture";

test("edits and serializes all Angular inline content modes", async ({
  page,
}) => {
  await page.goto("/?inline-content");
  const liveViews = page.getByTestId("live-views");
  await expect(liveViews).toHaveText("3");

  for (const type of ["angularAtom", "angularPlain", "angularStyled"]) {
    const inline = page.locator(`[data-inline-content-type="${type}"]`);
    const paragraph = inline.locator("..");
    await paragraph.evaluate((element) => {
      element.closest<HTMLElement>("[contenteditable=true]")?.focus();
      window.getSelection()?.collapse(element.firstChild, 0);
    });
    await page.keyboard.press("Shift+End");
    await expect
      .poll(() => page.evaluate(() => window.getSelection()?.toString()))
      .toMatch(/^before .* after$/);
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() =>
        paragraph.evaluate((element) => {
          const selection = window.getSelection();
          return (
            selection?.isCollapsed && selection.anchorNode === element.lastChild
          );
        }),
      )
      .toBe(true);

    const slot = inline.locator("[data-editable]");
    let edited: string | undefined;
    if (type !== "angularAtom") {
      const original = type === "angularPlain" ? "plain" : "styled";
      await expect(slot).toHaveText(original);
      await slot.evaluate((element) => {
        const text =
          element.querySelector("strong")?.firstChild ?? element.firstChild;
        window.getSelection()?.collapse(text, 1);
      });
      await page.keyboard.insertText("X");
      edited = original[0] + "X" + original.slice(1);
      await expect(slot).toHaveText(edited);
      if (type === "angularStyled") {
        await expect(slot.locator("strong")).toHaveText(edited);
      }
    }

    await inline.getByRole("button", { name: "initial" }).click();
    await expect(inline.getByRole("button", { name: "updated" })).toBeVisible();
    if (edited !== undefined) {
      await expect(slot).toHaveText(edited);
    }
    await expect(paragraph).toContainText(" after");
    await expect(liveViews).toHaveText("3");
  }

  await page.getByRole("button", { name: "Round-trip HTML" }).click();
  await expect(page.getByTestId("round-trip")).toContainText(
    'data-exported-atom="updated"',
  );
  await expect(page.getByTestId("external-views")).toHaveText("0");
  await page.getByRole("button", { name: "Remove inline content" }).click();
  await expect(liveViews).toHaveText("0");
});
