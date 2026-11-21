const assert = require("node:assert/strict");
const { test } = require("node:test");
const { exerciseBrowser } = require("./browser.cjs");

const app = exerciseBrowser();

test("the generated dropdown follows source order and highlights only the selected item", async () => {
    await app.visit("six");
    const list = app.page.locator("#myList > li");
    const select = app.page.getByRole("combobox");
    const items = await list.allTextContents();
    assert.deepEqual((await select.locator("option").allTextContents()).slice(1), items);
    for (const item of items) {
        await select.selectOption(item);
        assert.deepEqual(await app.page.locator("#myList > .selected").allTextContents(), [item]);
    }
    await select.selectOption("");
    assert.equal(await app.page.locator("#myList > .selected").count(), 0);
});

test("row and box highlighting remains scoped when other elements precede the sample", async () => {
    await app.visit("seven");
    await app.page.locator("table").evaluate(table => {
        const heading = table.createTHead().insertRow();
        heading.insertCell().textContent = "Example heading";
    });
    await app.page.getByRole("button").click();
    assert.equal(await app.page.locator("tr.highlighted").innerText(), "Row 3");
    assert.equal(await app.page.getByRole("status").innerText(), "Row 3 is highlighted.");

    await app.visit("eight");
    await app.page.evaluate(() => document.body.prepend(document.createElement("div")));
    await app.page.getByRole("button").click();
    assert.equal(await app.page.locator("div.highlighted").innerText(), "Div 2");
    assert.equal(await app.page.getByRole("status").innerText(), "Div 2 is highlighted.");
});

test("the ordered list preserves displayed option labels literally and replaces previous results", async () => {
    await app.visit("ten");
    const fruits = app.page.getByRole("combobox");
    await fruits.evaluate(select => {
        const option = new Option("stored text");
        option.label = "<Tea & coffee>";
        select.add(option);
    });
    const labels = await fruits.locator("option").evaluateAll(options => options.map(option => option.label));
    for (let i = 0; i < 2; i++) {
        await app.page.getByRole("button").click();
        assert.deepEqual(await app.page.locator("#result > li").allTextContents(), labels);
        assert.equal(await app.page.locator("#result > li > *").count(), 0);
    }
});

test("menu insertion respects the placeholder, selected label and repeated selections", async () => {
    await app.visit("eleven");
    const select = app.page.getByRole("combobox");
    const add = app.page.getByRole("button");
    assert.equal(await add.isDisabled(), true);
    await select.evaluate(el => {
        const option = new Option("<Tea & coffee>", "drink");
        el.add(option);
    });
    await select.selectOption("drink");
    await add.click();
    await add.click();
    assert.deepEqual(await app.page.locator("#menu > li").allTextContents(), ["<Tea & coffee>", "<Tea & coffee>"]);
    assert.equal(await app.page.locator("#menu li > *").count(), 0);
    await select.selectOption("");
    assert.equal(await add.isDisabled(), true);
});

test("submenu disclosures start closed and support keyboard, pointer and touch", async () => {
    await app.visit("twelve");
    const menu = app.page.locator("details").first();
    const summary = menu.locator("summary");
    const open = () => menu.evaluate(element => element.open);
    assert.equal(await open(), false);
    await summary.focus();
    await summary.press("Enter");
    assert.equal(await open(), true);
    await summary.press("Escape");
    assert.equal(await open(), false);
    assert.equal(await summary.evaluate(el => document.activeElement === el), true);
    await summary.press("Tab");
    await summary.hover();
    assert.equal(await open(), true);
    await app.page.locator("nav").hover();
    assert.equal(await open(), false);
    await summary.tap();
    assert.equal(await open(), true);
    await summary.tap();
    assert.equal(await open(), false);
});

test("editing the dropdown handles blank and literal text, empty lists and restoration", async () => {
    await app.visit("thirteen");
    const input = app.page.getByLabel("New option");
    const options = app.page.locator("#myDropdown > option");
    const add = async (name, value) => {
        await input.fill(value);
        await app.page.getByRole("button", { name, exact: true }).click();
    };
    await add("Add After All", " ");
    assert.equal(await options.count(), 3);
    assert.match(await app.page.getByRole("status").innerText(), /Enter an item/);
    await add("Add Before First", " Kiwi ");
    await add("Add After First", "<Tea & coffee>");
    await add("Add After All", "Peach");
    assert.deepEqual(await options.allTextContents(), ["Kiwi", "<Tea & coffee>", "Apple", "Mango", "Banana", "Peach"]);
    await app.page.getByRole("button", { name: "Empty All Items" }).click();
    await add("Add After First", "Only item");
    await add("Add After All", "Second item");
    await app.page.getByRole("combobox").selectOption("Second item");
    await app.page.getByRole("button", { name: "Remove Dropdown" }).click();
    assert.equal(await app.page.getByRole("combobox").count(), 0);
    assert.equal(await input.isDisabled(), true);
    assert.equal(await app.page.getByRole("button", { name: "Add After All" }).isDisabled(), true);
    await app.page.getByRole("button", { name: "Restore Dropdown" }).click();
    assert.equal(await input.isEnabled(), true);
    assert.deepEqual(await options.allTextContents(), ["Only item", "Second item"]);
    assert.equal(await app.page.getByRole("combobox").inputValue(), "Second item");
});

test("numbered list colors match visible odd and even positions", async () => {
    await app.visit("fourteen");
    const styles = await app.page.getByRole("listitem").evaluateAll(items => items.map(item => ({
        parity: item.className, background: getComputedStyle(item).backgroundColor, color: getComputedStyle(item).color
    })));
    assert.equal(styles.length, 5);
    styles.forEach((style, index) => {
        assert.equal(style.parity, index % 2 ? "even" : "odd");
        assert.notEqual(style.background, "rgba(0, 0, 0, 0)");
        assert.equal(style.color, "rgb(255, 255, 255)");
    });
    assert.notEqual(styles[0].background, styles[1].background);
});

test("the color swatch matches the initial and changed dropdown choice", async () => {
    await app.visit("fifteen");
    const select = app.page.getByRole("combobox");
    assert.equal(await app.page.locator("#selection").innerText(), "Red");
    for (const color of ["orange", "purple", "blue", "yellow", "green", "red"]) {
        await select.selectOption(color);
        assert.equal((await app.page.locator("#selection").innerText()).toLowerCase(), color);
        assert.equal(await app.page.locator("#swatch").evaluate(swatch => swatch.style.backgroundColor), color);
        const dark = ["green", "blue", "purple"].includes(color);
        const foreground = await select.locator("option:checked").evaluate(option => getComputedStyle(option).color);
        assert.equal(foreground, dark ? "rgb(255, 255, 255)" : "rgb(0, 0, 0)");
    }
});
