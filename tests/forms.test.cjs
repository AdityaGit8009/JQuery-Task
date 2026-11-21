const assert = require("node:assert/strict");
const { test } = require("node:test");
const { exerciseBrowser } = require("./browser.cjs");

const app = exerciseBrowser();

test("submitting a name keeps the page in place and clears stale validation on edit", async () => {
    await app.visit("nine");
    const name = app.page.getByLabel("Your name");
    const status = app.page.getByRole("status");
    const originalPage = await app.page.evaluate(() => performance.timeOrigin);
    await name.fill("   ");
    await name.press("Enter");
    assert.equal(await status.innerText(), "Enter your name.");
    assert.equal(await name.getAttribute("aria-invalid"), "true");
    assert.equal(await name.evaluate(input => input === document.activeElement), true);
    await name.fill(" Riya Shah ");
    assert.equal(await status.innerText(), "");
    await name.press("Enter");
    assert.equal(await status.innerText(), "Name accepted.");
    assert.equal(await name.getAttribute("aria-invalid"), "false");
    assert.equal(await app.page.evaluate(() => performance.timeOrigin), originalPage);
});

test("resume checks accept supported extensions in any case and keep the file local", async () => {
    await app.visit("sixteen");
    const input = app.page.getByLabel("Resume file");
    const check = app.page.getByRole("button", { name: "Check file" });
    const status = app.page.getByRole("status");
    const posts = [];
    const recordPost = request => { if (request.method() === "POST") posts.push(request.url()); };
    app.page.on("request", recordPost);
    try {
        await check.click();
        assert.equal(await status.innerText(), "Select a file first.");
        for (const [name, valid] of [["resume.PDF", true], ["resume.doc", true], ["resume.Docx", true], ["resume.pdf.txt", false], ["resume", false]]) {
            await input.setInputFiles({ name, mimeType: "application/octet-stream", buffer: Buffer.from("example") });
            assert.equal(await status.innerText(), "");
            await check.click();
            assert.equal(await status.innerText(), valid
                ? "File extension accepted. The file stays in your browser."
                : "Choose a .pdf, .doc, or .docx file.", name);
            assert.equal(await status.evaluate(node => node.classList.contains("error")), !valid);
        }
        await input.setInputFiles([]);
        await check.click();
        assert.equal(await status.innerText(), "Select a file first.");
        assert.deepEqual(posts, []);
    } finally {
        app.page.off("request", recordPost);
    }
});

test("postal codes retain the complete pasted input and enforce the six-digit format", async () => {
    await app.visit("nineteen");
    const input = app.page.getByLabel("Postal PIN code");
    for (const [pin, valid] of [["560001", true], [" 560001 ", true], ["012345", false], ["12345", false], ["1234567", false], ["12 345", false], ["12A456", false], ["", false]]) {
        await input.fill(pin);
        assert.equal(await input.inputValue(), pin);
        await input.press("Enter");
        assert.equal(await input.getAttribute("aria-invalid"), String(!valid), pin);
        assert.equal(await app.page.getByRole("status").innerText(), valid ? "Valid PIN code format." : "Invalid PIN code format.");
    }
});

test("website validation handles schemes, domain names, ports and missing authorities", async () => {
    await app.visit("twenty");
    const input = app.page.getByLabel("Website address");
    const valid = [
        "example.org", "https://sub.example.technology:8443/a?q=1#section", "Example.MUSEUM?q=hi",
        "https://127.0.0.1:3000/", "localhost:8000", "[::1]:8000", "bücher.example", "example.org/?next=https://example.net"
    ];
    const invalid = [
        "ftp://example.org", "mailto:person@example.org", "person@example.org", "https:///missing-authority",
        "https:/example.org", "https://bad host.example", "file:///local", "/relative", "singleword", "",
        "https://bad..example", "https://-host.example", "http://example.org:65536"
    ];
    for (const [addresses, accepted] of [[valid, true], [invalid, false]]) {
        for (const address of addresses) {
            await input.fill(address);
            await input.press("Enter");
            assert.equal(await input.getAttribute("aria-invalid"), String(!accepted), address);
            assert.equal(await app.page.getByRole("status").innerText(), accepted
                ? "Valid website address." : "Enter a valid HTTP or HTTPS website address.", address);
        }
    }
});
