import { afterEach, expect, vi } from "vitest";

const consoleError = vi.spyOn(console, "error");

afterEach(() => {
  const errors = consoleError.mock.calls.slice();
  consoleError.mockClear();
  expect(errors, "Unexpected browser console errors").toEqual([]);
});
