---
paths:
  - 'tests/**'
---

# Tests

## Feature tests read fixture content
Point content tests at `tests/Fixtures/content` via `config(['content.path' => ...])` and call `withoutVite()` in `setUp()`. Add fixture Markdown there, never depend on the real `resources/content`. Fake extra themes through `config()`.
