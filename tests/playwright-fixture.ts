import { expect, test as base } from "@playwright/test";

export { expect };

export const test = base.extend<{ browserErrors: void }>({
  browserErrors: [
    async ({ context }, use) => {
      const errors: string[] = [];
      context.on("console", (message) => {
        if (message.type() === "error") {
          errors.push(message.text());
        }
      });
      context.on("weberror", (error) => errors.push(error.error().message));

      await use();

      expect(errors, "Unexpected browser errors").toEqual([]);
    },
    { auto: true },
  ],
});
