const assert = require("node:assert/strict");
const { readdir } = require("node:fs/promises");
const path = require("node:path");
const { test } = require("node:test");
const { exerciseBrowser } = require("./browser.cjs");

const app = exerciseBrowser();
const names = "first second third fourth five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone".split(" ");

test("the catalog links to every standalone exercise in order", async () => {
    await app.visit("index");
    const links = await app.page.locator("main ol a").evaluateAll(nodes => nodes.map(node => node.getAttribute("href")));
    const expected = names.map(name => name + ".html");
    const files = await readdir(path.resolve(__dirname, ".."));
    assert.deepEqual(links, expected);
    assert.deepEqual(expected.slice().sort(), files.filter(file => file.endsWith(".html") && file !== "index.html").sort());
});

test("each exercise initializes and links to the catalog and its neighbors", async () => {
    for (const [index, name] of names.entries()) {
        await app.visit(name);
        const state = await app.page.evaluate(() => ({
            jquery: jQuery.fn.jquery,
            language: document.documentElement.lang,
            viewport: document.querySelector('meta[name="viewport"]')?.content,
            unlabeled: Array.from(document.querySelectorAll('select, input:not([type="button"], [type="submit"])'))
                .filter(control => !control.labels.length).map(control => control.id),
            missingImages: Array.from(document.images).filter(img => !img.naturalWidth).map(img => img.src),
            links: Array.from(document.querySelectorAll('nav[aria-label="Exercise navigation"] a'),
                anchor => anchor.getAttribute("href"))
        }));
        assert.equal(state.jquery, "3.6.0", name);
        assert.equal(state.language, "en", name);
        assert.match(state.viewport, /width=device-width/, name);
        assert.deepEqual(state.unlabeled, [], name);
        assert.deepEqual(state.missingImages, [], name);
        const links = [];
        if (index > 0) links.push(names[index - 1] + ".html");
        links.push("index.html");
        if (index + 1 < names.length) links.push(names[index + 1] + ".html");
        assert.deepEqual(state.links, links, name);
    }
});
