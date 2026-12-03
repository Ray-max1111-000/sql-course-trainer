# SQL Course Trainer

An interactive course in databases and MySQL, from your first `SELECT` to transactions, indexes and data warehouses. The explanations are in English, with the Swedish terms used in class.

SQL runs in your browser, so there is nothing to install.

## Start

Open **https://ray-max1111-000.github.io/sql-course-trainer/**

Or download the repository and open `index.html` in a browser. You need an internet connection, because the SQL engine ([sql.js](https://github.com/sql-js/sql.js)) and the font load from the web.

## What is in it

- **9 lessons** with examples you can run and change
- **54 exercises** that are marked automatically, and 44 quiz questions
- **5 workshops**, from a small café database to a full support desk
- **7 projects** to build on your own computer
- **Practice exam**, playground and flashcards (Swedish to English)

Your progress is saved in your browser.

## How close is it to real MySQL?

The page translates MySQL syntax to SQLite. All SQL answers and examples were also run on MySQL 8.4. Some things differ:

- MySQL stops a `GROUP BY` query that selects a column outside the group (error 1055). This page allows it.
- Procedures with `DECLARE`, `IF` blocks or loops only run in real MySQL.
- `GRANT` and `REVOKE` are simulated.
- `EXPLAIN` shows SQLite's plan.
- Python exercises are checked by their text. The code is not run.

## Change the content

| File | Contents |
| --- | --- |
| `lessons-1.js` | Practice databases, lessons 1-5 |
| `lessons-2.js` | Lessons 6-9, workshops, projects, study plan, words |
| `engine.js` | Runs the SQL and marks the answers |
| `app.js` | The page itself |

After a change, open the page and run `selfTest()` in the browser console. It tries every model answer and lists anything that fails.
