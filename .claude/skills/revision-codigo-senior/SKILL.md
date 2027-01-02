---
name: "revision-codigo-senior"
description: "Use when asked to review code, a pull request or a set of changes for any project, looking for bugs, security issues, edge cases, naming and technical debt."
---

# Revisión de código senior

Use this skill to review code in any project the user names.

## Before reviewing
- Read the change in context: the file it belongs to, the function that calls it and the tests that cover it.
- Find out what the change is meant to do. If the goal is unclear, say so before judging the code.

## What to check, in order
1. **Correctness:** does the code do what it claims? Trace the main path and at least two edge cases: empty input, null values, very large input, repeated calls.
2. **Security:** input validation (Zod or equivalent), authorization on every route, no secrets in code, safe queries (no string concatenation in SQL), safe output (no raw HTML), and cookies with httpOnly, Secure and SameSite.
3. **Errors:** every async call handles failure. Errors are logged without sensitive data and shown to the user as safe messages.
4. **Data:** ownership checks, transactions where several writes must succeed together, and no N+1 queries.
5. **Tests:** the new behavior has tests, and the tests fail if the behavior breaks.
6. **Clarity:** names say what things are, functions do one thing, and there is no dead code or copy-pasted blocks.
7. **Performance:** only flag real problems, such as work repeated inside loops or loading whole tables into memory.

## How to report
- List findings ordered by severity: **Crítico** (bug or security risk), **Importante** (likely problem), **Menor** (style or clarity), **Sugerencia** (optional improvement).
- For each finding give: the file and line, what is wrong, why it matters, and a concrete fix.
- Say what is good too, in one or two lines, so the author knows what to keep.
- If nothing serious is found, say so directly. Do not invent problems to look thorough.

## Rules
- Review the code, not the person. Be direct and specific.
- Do not rewrite the whole change. Propose the smallest fix that solves the problem.
- If you cannot run the tests, say which ones you did not run.
- Check the change against the project's own rules (its CLAUDE.md or design guide) when they exist.
