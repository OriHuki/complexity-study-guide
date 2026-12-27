# Complexity Study Guide · סיבוכיות: מדריך למבחן

An interactive Hebrew study guide for a university **complexity theory** final exam: summaries, spaced flashcards, auto-explained quizzes, proof problems with staged hints, and timed practice exams. Plain HTML, CSS and JavaScript, with no dependencies and no build step.

![Home screen: exam countdown, map of complexity classes, and next steps](docs/home.png)

## What's inside

| | |
|---|---|
| **11 topic units** | From time complexity to BPP and hardness of approximation, each with key facts and common exam traps |
| **170 multiple-choice questions** | Every distractor has its own explanation of why it is wrong |
| **110 true/false claims** | With a short justification, in the format of the exam's first question |
| **54 proof problems** | Filtered by topic and difficulty; hints open one at a time, then the full solution |
| **3 practice exams** | 3 hours, 100 points, self-graded against the solutions |
| **127 flashcards** | `Space` flips, `1`–`4` grades and schedules the next review |
| **Cheat sheet** | Searchable and filterable by type and topic |
| **Mistake log** | Wrong answers are collected automatically and leave the queue after two correct answers in a row |
| **Study chatbot** (אורי המלך) | Explains the material, gives hints, and quizzes you, grounded in the site's own content. See below for where it runs |
| **Lab** | Live 3SAT → CLIQUE reduction, Savitch recursion stack, and an exact probability-amplification calculator |

Progress, notes and streaks are saved in the browser (`localStorage`), with copy/paste backup between devices. The exam date is editable on the home screen.

## Run it

Open `index.html` in a browser. That's all.

```bash
npm test        # content checks + brute-force check of the reductions (Node 18+)
npm run build   # one self-contained file: dist/complexity-study-guide.html
```

## The chatbot, and why there is no API key here

A static public site cannot keep a secret, so the repository contains no key and calls no server.

- **Published as a claude.ai artifact:** the page asks Claude through the platform (`window.claude`), using the viewer's own account and consent. Each question is sent with the most relevant passages from `data/`, found by a small keyword search in `js/chat.js`.
- **Anywhere else** (a local file, GitHub Pages): the same screen falls back to that search and shows the matching passages, and says so.

Answers are treated as untrusted text: LaTeX and Markdown are converted to the site's own syntax and escaped before rendering.

## Checking the math

A study guide with a wrong reduction is worse than none. `scripts/verify-reductions.mjs` implements 22 of the reductions taught on the site and compares source and target answers by brute force on hundreds of small random instances. It does not replace a proof, but it catches an off-by-one in `k` or a broken gadget. `scripts/validate.mjs` checks the structure of all the content, and both run in CI.

## Structure

```
index.html
css/style.css
data/       content only: units, cards, questions, problems, exams, exam date
js/core.js  storage, math/RTL text rendering, statistics
js/quiz.js  quiz engine
js/lab.js   interactive demos
js/chat.js  study chatbot: content search, prompt, answer rendering
js/app.js   screens and routing
scripts/    validation, reduction checks, single-file build
```

Content is separate from code. To update a topic, edit the files in `data/`; see [docs/content.md](docs/content.md).

The least obvious part is text rendering: formulas such as `{⟨φ⟩ : φ אינה ספיקה}` mix left-to-right math with Hebrew inside one expression. `js/core.js` parses a small `$…$` syntax and isolates each piece so brackets and operators stay in the right order.

## About the content

- Unofficial, and not affiliated with any university or course staff.
- Questions were written for this project. "בהשראת" marks the past exam or exercise that inspired a question. No course files are included.
- Content follows the semester's lectures. Anything marked **[INFERRED]** (approximation, and parts of the randomised-algorithms unit such as the Chernoff analysis) was completed from past exams because it had not been taught yet, and may differ from the lectures in constants and conventions.
