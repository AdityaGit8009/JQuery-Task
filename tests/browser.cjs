const assert = require("node:assert/strict");
const { readFile } = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const { after, before } = require("node:test");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");

function startServer() {
    return http.createServer(async (request, response) => {
        const pathname = new URL(request.url, "http://localhost").pathname;
        if (pathname === "/favicon.ico") {
            response.writeHead(204).end();
            return;
        }
        const file = pathname === "/" ? "index.html" : pathname.slice(1);
        if (!/^[\w-]+\.(html|webp)$/.test(file)) {
            response.writeHead(404).end();
            return;
        }
        try {
            const data = await readFile(path.join(root, file));
            const type = file.endsWith(".html") ? "text/html; charset=utf-8" : "image/webp";
            response.writeHead(200, { "Content-Type": type }).end(data);
        } catch {
            response.writeHead(404).end();
        }
    });
}

function exerciseBrowser() {
    let server, browser, page, base;
    const errors = [];
    before(async () => {
        server = startServer();
        await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
        base = "http://127.0.0.1:" + server.address().port + "/";
        browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH });
        page = await browser.newPage({ hasTouch: true });
        page.on("pageerror", error => errors.push(error.message));
        page.on("response", response => {
            if (response.status() >= 400) errors.push(response.status() + " " + response.url());
        });
        await page.route("https://code.jquery.com/jquery-3.6.0.min.js", route =>
            route.fulfill({ path: require.resolve("jquery/dist/jquery.min.js"), contentType: "application/javascript" }));
    });
    after(async () => {
        if (browser) await browser.close();
        if (server) await new Promise(resolve => server.close(resolve));
        assert.deepEqual(errors, [], "browser and HTTP errors");
    });
    return {
        get page() { return page; },
        async visit(name) {
            const response = await page.goto(base + name + ".html");
            assert.equal(response.status(), 200, name + " loads");
            if (name !== "index") {
                await page.evaluate(() => new Promise(resolve => jQuery(() => resolve())));
            }
        }
    };
}

module.exports = { exerciseBrowser };
