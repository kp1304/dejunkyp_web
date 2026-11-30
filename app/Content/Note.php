<?php

namespace App\Content;

/**
 * One Markdown note from the vault, already rendered to HTML.
 */
final readonly class Note
{
    /**
     * @param  array<string, string>  $properties  frontmatter shown to visitors, in file order
     * @param  list<string>  $tags
     * @param  list<array{level: int, text: string, id: string}>  $headings
     * @param  list<string>  $links  slugs of notes in the same area this note links to
     */
    public function __construct(
        public string $area,
        public string $slug,
        public string $title,
        public int $order,
        public array $properties,
        public array $tags,
        public string $titleHtml,
        public string $bodyHtml,
        public array $headings,
        public array $links,
        public ?string $display,
    ) {}

    public function isIndex(): bool
    {
        return $this->slug === $this->area;
    }
}
