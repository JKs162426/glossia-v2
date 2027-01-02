# Glossia

Language-learning app: React 19 + Vite (`client/`), Express 5 + MySQL
(`server/`), Playwright (`e2e/`). `README.md` explains the features, the data
flow and the security decisions: read the section you are about to change, and
update it in the same pull request. This file only holds the rules.

## Commands

Each package has its own `package.json`; there is none at the root.

| Where | Commands |
| --- | --- |
| `client/` | `npm run dev`, `npm test`, `npm run lint`, `npm run build` |
| `server/` | `npm run dev`, `npm run test:unit`, `npm run test:integration`, `npm run lint`, `npm run migrate` |
| `e2e/` | `npm test`, `npm run lint` |

Integration and e2e tests need MySQL and `server/.env.test`. If you couldn't
run a suite, say which one.

## Rules that are easy to break

**Code**
- JavaScript with ES modules, not TypeScript. Keep the style of the file you
  are in; don't reformat or refactor what the task doesn't need.
- Server requests go route → auth → validators → controller → model. A route
  without `authMiddleware` is public. SQL lives in the models, always with `?`
  parameters.
- Anything that belongs to a learner is read and changed with `user_id` in the
  query, taken from `req.user.id` and never from the request body.
- Writes that must succeed together share one transaction.

**Database**
- Never edit a migration that is already on `main`: each file runs once. Add
  the next number in `server/db/migrations/`.
- Production is TiDB, while CI runs MySQL 8.4, so CI can't catch a migration
  TiDB refuses. Make one change per `ALTER TABLE`, and read JSON by key.

**Lessons**
- Unit and lesson ids are positional (`a1-u1-l3`) and progress is stored under
  them. Add units at the end of a level and lessons at the end of a unit; never
  insert, reorder or remove either.
- Titles need English and Spanish. Words need all 9 languages: one missing word
  turns that whole language into "Coming soon".

**Kept in two places: change both**
- `checkTyped`: `server/src/services/exerciseService.js` and
  `client/src/lib/exercises.js`.
- Password rules: `server/src/middleware/validators.js` and
  `client/src/lib/passwordRules.js`. No test compares them.
- Languages: `server/src/config/languages.js` and `client/src/lib/languages.js`.
- Avatars: `server/src/config/avatars.js` and `client/src/lib/avatars.js`.
- API messages: `server/src/config/messages.js` and
  `client/src/i18n/messages/api-es.js`.
- Interface text: `client/src/i18n/messages/en.js` and `es.js`. No visible text
  is written directly in a component.

**Interface**
- Use the tokens in `client/src/index.css`; don't add loose colors.
- Check every change at 390 px, with the keyboard, and in English and Spanish.
- No inline `<style>`, external fonts or external scripts: the CSP blocks them.

**Secrets**
- Never commit `.env` files, keys or real user data. Gemini is always mocked in
  tests.

## How we work

1. **Agree first.** Say in a few lines what will change and how we'll know it
   works. Ask when something is ambiguous.
2. **Jesús writes code too.** When a task has new logic, offer him one function
   to write before writing it yourself, and review his version. He decides;
   routine work can be yours.
3. **Small pull requests.** One change each, around 200 changed lines at most,
   without counting tests, lockfiles and lesson content. Split anything larger.
4. **Tests come with the change**, and must fail if the behavior breaks.
5. **Independent review.** Once CI is green, run the `senior-reviewer` agent
   and give it only the pull request number: no summary, no reasons, no hints.
   Show Jesús its report as written, including what you disagree with.
   Critical and important findings are fixed and the agent runs again, or he
   decides to accept them.
6. **Jesús merges.** Before that he explains the change in his own words. Never
   merge, or enable auto-merge, unless he asks for that pull request.

Branches are `feature/…`, `fix/…`, `test/…` or `docs/…`, never commits to `main`, which
deploys to production. Commits, pull requests and docs are in English; talk to
Jesús in Spanish.
