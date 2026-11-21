const assert = require("node:assert/strict");
const { test } = require("node:test");
const { exerciseBrowser } = require("./browser.cjs");

const app = exerciseBrowser();

test("multiplication replaces its ten rows and distinguishes zero from a missing number", async () => {
    await app.visit("first");
    const input = app.page.getByLabel("Number", { exact: true });
    const result = app.page.locator("#result");
    for (const number of ["0", "-2", "1.5"]) {
        await input.fill(number);
        await input.press("Enter");
        const expected = Array.from({ length: 10 }, (_, index) => {
            const factor = index + 1;
            return number + " x " + factor + " = " + Number(number) * factor;
        });
        assert.deepEqual(await result.locator("div").allTextContents(), expected);
    }
    await input.fill("");
    await input.press("Enter");
    assert.equal(await result.locator("div").count(), 0);
    assert.equal(await result.innerText(), "Enter a number to generate its table.");
});

test("all arithmetic operators handle missing input and recover from division errors", async () => {
    await app.visit("second");
    const a = app.page.getByLabel("First number");
    const b = app.page.getByLabel("Second number");
    const result = app.page.locator("#result");
    await a.fill("7.5");
    for (const button of ["Add", "Subtract", "Multiply", "Divide"]) {
        await app.page.getByRole("button", { name: button, exact: true }).click();
        assert.equal(await result.innerText(), "Enter both numbers.", button);
    }
    await b.fill("0");
    await app.page.getByText("Divide", { exact: true }).click();
    assert.equal(await result.innerText(), "Cannot divide by zero.");
    await b.fill("2.5");
    for (const [button, value] of [["Add", "10"], ["Subtract", "5"], ["Multiply", "18.75"], ["Divide", "3"]]) {
        await app.page.getByRole("button", { name: button, exact: true }).click();
        assert.equal(await result.innerText(), value, button);
        assert.equal(await result.evaluate(node => node.classList.contains("error")), false);
    }
    await a.fill("1e308");
    await b.fill("1e308");
    await app.page.getByText("Multiply", { exact: true }).click();
    assert.match(await result.innerText(), /outside the supported number range/);
});

test("heights distinguish all tied leaders from missing or nonpositive measurements", async () => {
    await app.visit("third");
    const inputs = app.page.getByRole("spinbutton");
    const invalid = "Enter a positive height for each person, using the same unit.";
    const cases = [
        [["", "150", "160"], invalid],
        [["150", "-1", "170"], invalid],
        [["150", "0", "170"], invalid],
        [["180.5", "179", "180"], "Person 1 is tallest."],
        [["180", "180.5", "179"], "Person 2 is tallest."],
        [["179", "180", "180.5"], "Person 3 is tallest."],
        [["175", "175", "170"], "Person 1 and Person 2 are tied for tallest."],
        [["175", "170", "175"], "Person 1 and Person 3 are tied for tallest."],
        [["170", "175", "175"], "Person 2 and Person 3 are tied for tallest."],
        [["175", "175", "175"], "All three people are the same height."]
    ];
    for (const [values, expected] of cases) {
        for (const [index, value] of values.entries()) await inputs.nth(index).fill(value);
        await inputs.last().press("Enter");
        assert.equal(await app.page.getByRole("status").innerText(), expected, values.join(", "));
    }
});
