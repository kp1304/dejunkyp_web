---
paths:
  - 'resources/views/**'
---

# Views

## Theme-owned views and styles
Render pages with `view($themes->view('name'))`, never a hard-coded view name. Theme views, components and CSS live under the theme's key (`themes/{key}/`, `components/themes/{key}/`, `css/themes/{key}-*.css`, scoped by `[data-theme='{key}']`). Themes never hold content. A new look is a new theme, not an edit of an old one.

## Custom prefixed classes over Tailwind utilities
Style markup with BEM-style custom classes using the layout's prefix (`nw-`, `nv-`, `nm-`, `nb-`, `nd-`; state as `is-*`), defined in the theme's CSS file. Do not use Tailwind utility classes in markup. Tailwind supplies only the `@theme` tokens.
