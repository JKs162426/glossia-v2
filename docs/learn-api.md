# Learning path API

The routes behind the Learn page and the lessons (`server/src/routes/learnRoutes.js`).
All of them need a session: without the cookie they answer 401.

`language` is the language being learned: `en`, `es`, `fr`, `de`, `it`, `pt`,
`ru`, `zh` or `ja`. Errors are `{ code, message }`; a wrong parameter answers 400. The examples are real answers, for a learner of Spanish who speaks
English, with long lists cut (`…`).

| Method and path                        | Purpose                                                |
| -------------------------------------- | ------------------------------------------------------ |
| `GET /api/learn/languages`             | Which languages have all their lessons                 |
| `GET /api/learn/path?language=`        | Levels, units and lessons, with the learner's progress |
| `GET /api/learn/lessons/:id?language=` | A lesson's words (the app uses the next two instead)   |
| `POST /api/learn/lessons/:id/attempts` | Open a lesson: builds its exercises                    |
| `POST /api/learn/lessons/:id/complete` | Finish it: grades the answers, saves score and XP      |

## GET /api/learn/languages

`available` is false while a word of any level is missing in that language.
The app then shows it as "Coming soon".

```json
{
  "languages": [
    { "code": "en", "available": true },
    { "code": "es", "available": true },
    "…"
  ]
}
```

## GET /api/learn/path

```json
{
  "language": "es",
  "available": true,
  "baseLanguage": "en",
  "levels": [
    {
      "id": "A1",
      "title": "Beginner",
      "description": "Greetings, people, numbers, food and your first verbs.",
      "status": "open",
      "completed": 0,
      "total": 42,
      "units": [
        {
          "id": "a1-u1",
          "title": "First Words",
          "icon": "chat",
          "nodes": [
            {
              "id": "a1-u1-l1",
              "type": "lesson",
              "title": "Hello!",
              "wordCount": 6,
              "status": "current",
              "stars": 0
            },
            "…"
          ]
        },
        "…"
      ]
    },
    "…"
  ]
}
```

- `baseLanguage`: the language of titles and meanings, `en` or `es`.
- `completed` and `total` count lessons and checkpoints.

Level `status`:

| Value         | Meaning                                      |
| ------------- | -------------------------------------------- |
| `open`        | At least one lesson can be played            |
| `locked`      | It has lessons, all of them locked           |
| `coming_soon` | No lessons yet (B1 and B2); `units` is empty |

Node `status` (`type` is `lesson` or `checkpoint`):

| Value       | Meaning                                                        |
| ----------- | -------------------------------------------------------------- |
| `completed` | Passed; can be replayed                                        |
| `current`   | The next one                                                   |
| `available` | Open but not next: added behind lessons the learner had passed |
| `locked`    | Can't be opened yet                                            |

In a `locked` level each lesson also carries its `words`, for the preview:

```json
{
  "id": "a2-u1-l1",
  "type": "lesson",
  "title": "At the Airport",
  "wordCount": 6,
  "status": "locked",
  "stars": 0,
  "words": [{ "term": "el aeropuerto", "meaning": "airport" }, "…"]
}
```

## POST /api/learn/lessons/:id/attempts

Body: `language`, and `canSpeak` (boolean, optional): true when the browser
can speak, which adds two dictations.

```json
{ "language": "es", "canSpeak": true }
```

Answers 201 with the lesson, an `attemptId` and the exercises:

```json
{
  "id": "a1-u1-l1",
  "type": "lesson",
  "title": "Hello!",
  "level": "A1",
  "unitTitle": "First Words",
  "unitIcon": "chat",
  "language": "es",
  "baseLanguage": "en",
  "attemptId": 3651,
  "exercises": [
    {
      "type": "choice",
      "card": { "term": "hola", "meaning": "hello" },
      "options": ["grandparents", "yes", "how old are you?", "hello"],
      "answer": "hello",
      "id": 0
    },
    "…"
  ]
}
```

| Exercise  | The learner                                                | Answer to send                                  |
| --------- | ---------------------------------------------------------- | ----------------------------------------------- |
| `choice`  | Picks the meaning of a word                                | The option picked                               |
| `reverse` | Picks the word for a meaning                               | The option picked                               |
| `type`    | Types the word; with `dictation: true`, the word they hear | The text typed                                  |
| `match`   | Pairs words and meanings (`pairs`)                         | Every try: `[term, term of the meaning picked]` |

`type` exercises carry `synonyms`, other answers that are also right.

Errors: 403 `lesson_locked`, 404 `lesson_not_found`, 409 `lesson_coming_soon`
(the language is missing words).

```json
{
  "code": "lesson_locked",
  "message": "Finish the previous lessons to unlock this one"
}
```

## POST /api/learn/lessons/:id/complete

Body: `language`, `attemptId` and `answers`, the first answer to each
exercise, in order.

```json
{
  "language": "es",
  "attemptId": 3651,
  "answers": ["hello", "goodbye", "please", "…"]
}
```

```json
{
  "score": 100,
  "stars": 3,
  "xp": 15,
  "firstCompletion": true,
  "levelCompleted": false,
  "nextLessonId": "a1-u1-l2",
  "newStreak": 1,
  "newBadges": [
    {
      "id": "speed-run",
      "name": "Speed Run",
      "description": "Finish a lesson in under 2 minutes with 80% or more.",
      "icon": "bolt"
    },
    "…"
  ]
}
```

- `stars`: 3 from a score of 90, 2 from 70, 1 below that.
- `xp`: 10 for a lesson and 20 for a checkpoint the first time, 5 for a
  replay, and 5 more for a score of 100.
- `newStreak` is `null` unless this is the first activity of the day.

Sending the same attempt again returns the same answer, with no more XP.

Errors: 400 `result_mismatch` (not one answer per exercise), 404
`attempt_gone` (older than 24 hours, or not this learner's), and the ones of
opening a lesson.
