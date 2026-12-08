# JQuery-Task

A collection of 21 standalone jQuery exercises. The [exercise index](index.html) links to each example in its original order.

[Open the live demo on Vercel](https://adityagit-jquery-exercises.vercel.app)

## Local preview

From the repository root, run the following command, then open [localhost on port 8000](http://localhost:8000/).

```sh
python -m http.server 8000
```

The examples load jQuery from `code.jquery.com` when you open them, so the browser needs internet access.

## Exercises to try

- [Arithmetic operations](second.html) demonstrates button events and reading input values.
- [Add items to a menu](eleven.html) demonstrates inserting items into an existing list.
- [Resume file validation](sixteen.html) demonstrates checking a selected file extension in the browser.
- [Image controls](twentyone.html) demonstrates showing, hiding and toggling an image.

Each HTML file contains the markup and event handlers for that exercise.

## Browser tests

With Node.js 20 or newer and npm installed, run these commands from the repository root.

```sh
npm ci
npx playwright install chromium
npm test
```

The tests start a temporary local server and run the exercises in Chromium. They load the same jQuery version from the pinned npm package. To use an existing Chromium or Chrome installation, set the environment variable `BROWSER_PATH` to its executable path.
