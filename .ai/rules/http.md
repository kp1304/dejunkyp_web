---
paths:
  - 'app/Http/**'
---

# Http

## Content lives in the Markdown vault
Site content is Markdown in the vault (`config('content.path')`), read by plain classes in `app/Content`. Do not add Eloquent models, migrations or a service/repository layer for content. Add or extend an `app/Content` class and inject it.
