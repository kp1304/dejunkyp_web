---
paths:
  - 'app/Content/**'
---

# Content

## Content lives in the Markdown vault
Site content is Markdown in the vault (`config('content.path')`), read by plain classes in `app/Content`. Do not add Eloquent models, migrations or a service/repository layer for content. Add or extend an `app/Content` class and inject it.

## Content items are final readonly classes
Model a single content item as a `final readonly class` with promoted public properties. Return aggregate structures as arrays with PHPDoc array shapes.
