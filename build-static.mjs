import { copyFile, lstat, mkdir, realpath, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = await realpath(fileURLToPath(new URL(".", import.meta.url)));
const output = join(root, "dist");

// Keep the published file list explicit. Add new public assets here.
const publicFiles = [
  "eight.html",
  "eighteen.html",
  "eleven.html",
  "fifteen.html",
  "first.html",
  "five.html",
  "fourteen.html",
  "fourth.html",
  "index.html",
  "nine.html",
  "nineteen.html",
  "second.html",
  "seven.html",
  "seventeen.html",
  "six.html",
  "sixteen.html",
  "ten.html",
  "third.html",
  "thirteen.html",
  "topHighlights-cm-yogi.webp",
  "topHighlights-cucet-toppers.webp",
  "topHighlights-indiaNavy.webp",
  "topHighlights-maka-trophy.webp",
  "twelve.html",
  "twenty.html",
  "twentyone.html"
];

const existingOutput = await lstat(output).catch((error) => {
  if (error.code === "ENOENT") return null;
  throw error;
});
if (existingOutput && (!existingOutput.isDirectory() || (await realpath(output)) !== output)) {
  throw new Error("Expected dist to be a regular build directory");
}
await rm(output, { recursive: true, force: true });
for (const file of publicFiles) {
  const source = join(root, file);
  if ((await realpath(source)) !== source || !(await lstat(source)).isFile()) {
    throw new Error(`Expected a regular file in the repository: ${file}`);
  }
  const target = join(output, file);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(source, target);
}
