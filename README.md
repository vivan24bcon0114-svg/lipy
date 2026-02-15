# Lipi — Language Learning Site

A simple, beautiful language learning site with flashcards, common phrases, and quizzes. Progress is saved in your browser (localStorage).

## How to run

Open `index.html` in your browser (double-click the file or use **File → Open**). No server or build step required.

Or from the project folder:

```bash
# Optional: serve with a simple HTTP server
npx serve .
# then open http://localhost:3000
```

## Features

- **Home** — Pick a language (Spanish, French, German, Japanese) and jump to practice.
- **Flashcards** — Tap to flip, use arrows to move. Shuffle to randomize.
- **Phrases** — Browse phrases by category (Greetings, Basics, Getting around).
- **Quiz** — Multiple-choice translation quiz (5, 10, or 15 questions).
- **Progress** — Percentage in the header reflects cards viewed and quiz scores; stored per language.

## Adding more content

Edit `data.js`: add entries to `flashcards` and `phrases` for each language code (`es`, `fr`, `de`, `ja`), or add a new language key and use it in the `<select>` in `index.html`.
