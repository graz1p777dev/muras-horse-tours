/** A page in the installed Chrome with the project folder at its address, for pictures that need a GPU. */
import { createReadStream, existsSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));

/** @param {Record<string, (request: http.IncomingMessage, response: http.ServerResponse) => void>} [routes] */
export async function openStudio(routes = {}) {
  const server = http.createServer((request, response) => {
    const url = decodeURIComponent((request.url ?? "/").split("?")[0]);
    const route = Object.keys(routes).find((prefix) => url.startsWith(prefix));
    if (route) return routes[route](request, response);
    if (url === "/") return response.setHeader("content-type", "text/html").end('<!doctype html><link rel="icon" href="data:,"><title>studio</title>');
    const file = path.join(ROOT, path.normalize(url));
    if (!file.startsWith(ROOT) || !existsSync(file)) return response.writeHead(404).end();
    if (file.endsWith(".js")) response.setHeader("content-type", "text/javascript");
    createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
  const address = `http://127.0.0.1:${server.address().port}/`;
  return {
    async page() {
      const page = await browser.newPage();
      page.on("console", (message) => message.type() === "error" && console.error(message.text()));
      page.on("pageerror", (error) => console.error(error));
      await page.goto(address);
      return page;
    },
    async close() {
      await browser.close();
      server.close();
    },
  };
}
