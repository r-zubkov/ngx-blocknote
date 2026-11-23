import { expect, test } from "vitest";

test("runs with a live browser document", () => {
  const host = document.createElement("div");
  document.body.append(host);
  try {
    expect(host.isConnected).toBe(true);
    expect(window).toBe(document.defaultView);
  } finally {
    host.remove();
  }
});
