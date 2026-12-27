import type { Page } from "@playwright/test";
import { expect, test } from "../playwright-fixture";

const modes = ["direct", "host", "dom", "angular"] as const;
const rounds = 7;
const keystrokes = 20;

function percentile(samples: number[], fraction: number) {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * fraction) - 1]!.toFixed(1);
}

async function measure(page: Page, mode: string) {
  await page.goto(`/?benchmark=${mode}`);
  const mount = await page.getByRole("button", { name: "Mount" }).evaluate(
    (button) =>
      new Promise<number>((resolve, reject) => {
        if (!(button instanceof HTMLButtonElement)) {
          throw new Error("Missing mount button");
        }
        const start = performance.now();
        button.click();
        function checkFrame() {
          if (
            document.querySelectorAll(".bn-editor [data-content-type]")
              .length !== 500
          ) {
            if (performance.now() - start > 5000) {
              reject(new Error("Incomplete document"));
              return;
            }
            requestAnimationFrame(checkFrame);
            return;
          }
          requestAnimationFrame(() => {
            resolve(performance.now() - start);
          });
        }
        requestAnimationFrame(checkFrame);
      }),
  );
  const blocks = page.locator(".bn-editor [data-content-type]");
  expect(await blocks.count()).toBe(500);
  const first = blocks.first();
  await expect(first).toHaveText("Paragraph 1");
  await first.click();
  await page.keyboard.press("End");
  const samples = await first.evaluateHandle((block) => {
    const times: number[] = [];
    window.addEventListener(
      "keydown",
      (event) => {
        requestAnimationFrame(() => {
          if (
            block.textContent !==
            "Paragraph 1" + "x".repeat(times.length + 1)
          ) {
            throw new Error("Missing text at the first frame");
          }
          requestAnimationFrame(() => {
            times.push(performance.now() - event.timeStamp);
          });
        });
      },
      { capture: true },
    );
    return times;
  });
  for (let i = 0; i < keystrokes; i++) {
    await page.keyboard.press("x");
    await page.waitForFunction(
      ([times, count]) => times.length === count,
      [samples, i + 1] as const,
      { timeout: 5000 },
    );
  }
  await expect(first).toHaveText("Paragraph 1" + "x".repeat(keystrokes));
  return { mount, typing: await samples.jsonValue() };
}

test("mount and type in 500 blocks", async ({ page, browser }) => {
  console.log(`Chromium ${browser.version()}`);
  const results = new Map<string, { mount: number[]; typing: number[] }>();
  for (const mode of modes) {
    results.set(mode, { mount: [], typing: [] });
  }
  // Discard the first round and rotate the order to reduce timing bias.
  for (let round = 0; round <= rounds; round++) {
    for (let i = 0; i < modes.length; i++) {
      const mode = modes[(round + i) % modes.length]!;
      const sample = await measure(page, mode);
      if (round > 0) {
        const result = results.get(mode)!;
        result.mount.push(sample.mount);
        result.typing.push(...sample.typing);
      }
    }
  }
  for (const [mode, result] of results) {
    console.log(
      `${mode} (ms) median mount ${percentile(result.mount, 0.5)}, p95 typing ${percentile(result.typing, 0.95)}`,
    );
  }
});
