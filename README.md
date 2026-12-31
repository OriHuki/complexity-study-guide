# Complexity Study Guide · סיבוכיות: מדריך למבחן

An interactive Hebrew study guide for a university **complexity theory** final exam: summaries, spaced flashcards, auto-explained quizzes, proof problems with staged hints, and timed practice exams. Plain HTML, CSS and JavaScript, with no build step. The only third-party code is the Anthropic SDK in `vendor/`, loaded only if you add your own API key.

![Home screen: exam countdown, map of complexity classes, and next steps](docs/home.png)

## What's inside

| | |
|---|---|
| **11 topic units** | From time complexity to BPP and hardness of approximation, each with key facts and common exam traps |
| **200 multiple-choice questions** | Every distractor has its own explanation of why it is wrong |
| **149 true/false claims** | With a short justification, in the format of the exam's first question |
| **86 proof problems** | Filtered by topic and difficulty; hints open one at a time, then the full solution |
| **20 proof templates** | Fill-in skeletons for full answers (membership, hardness, closure, separation, search, NL, RP…), each with a worked example and a pre-submission checklist. One click puts the skeleton in a problem's draft |
| **How to approach a question** | Wording cues mapped to techniques, thinking methods, think-aloud walkthroughs, standard counterexamples and "what follows from what" |
| **37 diagrams** | Inline SVG in the units, templates and solutions: gadgets, computation trees, recursion, class maps |
| **Past exams by question** | 18 finals and midterms (2018–2025): for every question, what to practise on the site. Computability questions are marked as out of scope |
| **Written proofs, graded 0–100** | Get a question (or paste your own), write a full proof with a math symbol toolbar and live right-to-left preview, and Claude scores each part (construction, correctness, complexity) and lists what to fix |
| **3 practice exams** | 3 hours, 100 points, self-graded against the solutions |
| **169 flashcards** | `Space` flips, `1`–`4` grades and schedules the next review |
| **Cheat sheet** | Searchable and filterable by type and topic |
| **Definitions by week** | 185 definitions from the lectures, recitations and assignments, grouped by course week, with search and filters by source and type |
| **Mistake log** | Wrong answers are collected automatically and leave the queue after two correct answers in a row |
| **Study chatbot** (אורי המלך) | A floating button on every screen. Knows which topic or question is open, explains, gives hints, and quizzes you, grounded in the site's own content |
| **Lab** | Live 3SAT → CLIQUE reduction, Savitch recursion stack, and an exact probability-amplification calculator |

Progress, notes and streaks are saved in the browser (`localStorage`), with copy/paste backup between devices. The exam date is editable on the home screen.

## Run it

Open `index.html` in a browser. That's all.

```bash
npm test        # content checks + brute-force check of the reductions (Node 18+)
npm run build   # self-contained files in dist/ (index.html is the claude.ai variant)
```

## The chatbot and your API key

A static public site cannot keep a secret, so the repository contains no key. The chatbot answers from one of three sources:

- **Inside claude.ai:** the page asks Claude through the platform (`window.claude`), using the viewer's own account and consent.
- **Anywhere else, with your own key:** open the chat, choose "להכניס מפתח API", and paste a key from the [Claude Console](https://platform.claude.com/settings/keys). Usage is billed to that key, so a dedicated key with a spending limit is a good idea.
- **Without a key:** the chat searches the site's content and shows the matching passages. Proofs can still be written and compared with the solution, but not graded.

Proof grading uses the same connection. The grader gets the question, the site's reference solution and a rubric, and returns points per part; the page adds them up itself. The score is an estimate and can be wrong.

How the key is handled: it stays in the browser (`sessionStorage`, or `localStorage` if you tick "remember"), is sent only to `api.anthropic.com`, is left out of the progress backup, and can be deleted from the same screen. A Content-Security-Policy limits the page's network requests to that host. As with any key kept in a browser, avoid shared computers.

Each question is sent with the most relevant passages from `data/`, found by a small keyword search in `js/chat.js`. Answers are treated as untrusted text: LaTeX and Markdown are converted to the site's own syntax and escaped before rendering.

## Checking the math

A study guide with a wrong reduction is worse than none. `scripts/verify-reductions.mjs` implements 31 of the reductions taught on the site and compares source and target answers by brute force on hundreds of small random instances. It does not replace a proof, but it catches an off-by-one in `k` or a broken gadget. `scripts/validate.mjs` checks the structure of all the content, and both run in CI.

## Structure

```
index.html
css/style.css
data/       content only: units, cards, questions, problems, templates, definitions, exams, exam date
js/core.js  storage, math/RTL text rendering, statistics
js/figures.js  diagrams, generated as inline SVG
js/guide.js templates and approach screens
js/defs.js  definitions by week
js/past.js  past exams, question by question
js/write.js proof editor, live preview and grading
js/quiz.js  quiz engine
js/lab.js   interactive demos
js/chat.js  floating chatbot: content search, prompt, API key, answer rendering
js/app.js   screens and routing
vendor/     Anthropic SDK 1.25.0, bundled for the browser
scripts/    validation, reduction checks, single-file build
```

Content is separate from code. To update a topic, edit the files in `data/`; see [docs/content.md](docs/content.md).

The least obvious part is text rendering: formulas such as `{⟨φ⟩ : φ אינה ספיקה}` mix left-to-right math with Hebrew inside one expression. `js/core.js` parses a small `$…$` syntax and isolates each piece so brackets and operators stay in the right order.

## About the content

- Unofficial, and not affiliated with any university or course staff.
- Questions were written for this project. "בהשראת" marks the past exam or exercise that inspired a question. No course files are included.
- Content follows the semester's lectures. Anything marked **[INFERRED]** (approximation, and a few exam tools in the randomised-algorithms unit) was completed from past exams because it had not been taught yet, and may differ from the lectures in constants and conventions.
