const assert = require("node:assert/strict");
const { test } = require("node:test");
const { exerciseBrowser } = require("./browser.cjs");

const app = exerciseBrowser();

test("either swap button moves the original nodes with their values and event listeners", async () => {
    await app.visit("fourth");
    await app.page.evaluate(() => {
        const input = document.createElement("input");
        input.id = "sample-input";
        input.value = "unfinished draft";
        input.addEventListener("change", () => { input.dataset.changed = "yes"; });
        document.querySelector("#div1").append(input);
    });
    await app.page.locator("#btn1").click();
    const moved = app.page.locator("#div2 #sample-input");
    assert.equal(await moved.inputValue(), "unfinished draft");
    await moved.dispatchEvent("change");
    assert.equal(await moved.getAttribute("data-changed"), "yes");
    await app.page.locator("#btn2").click();
    assert.equal(await app.page.locator("#div1 #sample-input").inputValue(), "unfinished draft");
});

test("resizing keeps the last valid size and confines a wide image to its frame", async () => {
    await app.visit("five");
    await app.page.setViewportSize({ width: 320, height: 640 });
    const height = app.page.getByLabel("Height in pixels");
    const width = app.page.getByLabel("Width in pixels");
    const img = app.page.locator("#img1");
    await height.fill("120");
    await width.fill("900");
    await width.press("Enter");
    assert.equal(await img.getAttribute("width"), "900");
    assert.equal(await img.getAttribute("height"), "120");
    assert.equal(await app.page.locator(".image-frame").evaluate(frame => frame.scrollWidth > frame.clientWidth), true);
    assert.equal(await app.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    for (const [h, w] of [["", "50"], ["10", "0"], ["-3", "75"], ["45", "10.5"]]) {
        await height.fill(h);
        await width.fill(w);
        await width.press("Enter");
        assert.match(await app.page.getByRole("status").innerText(), /positive whole number/);
        assert.equal(await img.getAttribute("width"), "900");
        assert.equal(await img.getAttribute("height"), "120");
    }
});

test("leaving the input restores its original focus styling", async () => {
    await app.visit("seventeen");
    const input = app.page.getByLabel("Name");
    const background = () => input.evaluate(node => getComputedStyle(node).backgroundColor);
    const before = await background();
    await input.focus();
    assert.notEqual(await background(), before);
    await input.press("Tab");
    assert.equal(await background(), before);
});

test("keyboard and empty-area clicks generate full hex colors with readable text", async () => {
    await app.visit("eighteen");
    const button = app.page.getByRole("button", { name: "Change color" });
    for (const [hex, foreground] of [["000000", "white"], ["000001", "white"], ["ffffff", "black"], ["00ff00", "black"], ["000080", "white"]]) {
        await app.page.evaluate(hex => {
            Math.random = () => parseInt(hex, 16) / 0x1000000;
        }, hex);
        await button.press("Enter");
        assert.equal(await app.page.locator("#colorValue").innerText(), "#" + hex);
        assert.equal(await app.page.evaluate(() => getComputedStyle(document.body).color),
            foreground === "white" ? "rgb(255, 255, 255)" : "rgb(0, 0, 0)");
    }
    await app.page.evaluate(() => { Math.random = () => 0.5; });
    const area = await app.page.locator("#colorArea").boundingBox();
    await app.page.mouse.click(area.x + area.width - 4, area.y + area.height - 4);
    assert.equal(await app.page.locator("#colorValue").innerText(), "#800000");
});

test("image controls expose the current visibility and fit the mobile viewport", async () => {
    await app.visit("twentyone");
    await app.page.setViewportSize({ width: 320, height: 640 });
    const image = app.page.locator("#myImg");
    const show = app.page.getByRole("button", { name: "Show", exact: true });
    const hide = app.page.getByRole("button", { name: "Hide", exact: true });
    const toggle = app.page.getByRole("button", { name: "Show/Hide" });
    async function verify(visible) {
        assert.equal(await image.isVisible(), visible);
        assert.equal(await toggle.getAttribute("aria-expanded"), String(visible));
        assert.equal(await show.isDisabled(), visible);
        assert.equal(await hide.isDisabled(), !visible);
    }
    await verify(true);
    assert.equal(await image.evaluate(img => img.getBoundingClientRect().right <= innerWidth), true);
    for (const [control, visible] of [[hide, false], [show, true], [toggle, false], [toggle, true]]) {
        await control.press("Enter");
        await verify(visible);
    }
});
