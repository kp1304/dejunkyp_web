---
paths:
  - 'app/Http/Controllers/**'
---

# Controllers

## Theme-owned views and styles
Render pages with `view($themes->view('name'))`, never a hard-coded view name. Theme views, components and CSS live under the theme's key (`themes/{key}/`, `components/themes/{key}/`, `css/themes/{key}-*.css`, scoped by `[data-theme='{key}']`). Themes never hold content. A new look is a new theme, not an edit of an old one.
