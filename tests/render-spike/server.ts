import { createReadStream } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";

const host = "127.0.0.1";
const port = 4300;
const root = resolve("dist/render-spike/browser");

const contentTypes: Readonly<Record<string, string>> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

export default async function startRenderSpikeServer(): Promise<
  () => Promise<void>
> {
  const server = createServer((request, response) => {
    const pathname = new URL(request.url ?? "/", `http://${host}:${port}`)
      .pathname;
    const relativePath =
      pathname === "/" ? "index.csr.html" : pathname.slice(1);
    const pagePath =
      relativePath === "hydration" ? "hydration/index.html" : relativePath;
    const filePath = resolve(root, pagePath);

    if (!filePath.startsWith(`${root}${sep}`)) {
      response.writeHead(403).end();
      return;
    }

    response.setHeader(
      "Content-Type",
      contentTypes[extname(filePath)] ?? "application/octet-stream",
    );
    const stream = createReadStream(filePath);
    stream.on("error", () => response.writeHead(404).end());
    stream.pipe(response);
  });

  await new Promise<void>((resolveListening, rejectListening) => {
    server.once("error", rejectListening);
    server.listen(port, host, resolveListening);
  });

  return async () => {
    await new Promise<void>((resolveClosed, rejectClosed) => {
      server.close((error) => {
        if (error === undefined) {
          resolveClosed();
        } else {
          rejectClosed(error);
        }
      });
    });
  };
}
