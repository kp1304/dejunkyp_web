<?php

namespace App\Content;

use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Reads the Obsidian-style Markdown vault: one folder per site area,
 * one .md file per note. The note named after its folder is the
 * area's index (about/about.md). Files starting with "_" are skipped,
 * so a folder can keep a template next to its notes.
 */
class Vault
{
    /**
     * Frontmatter keys used for structure rather than shown as properties.
     */
    private const HIDDEN_PROPERTIES = ['title', 'order', 'display', 'group', 'graph'];

    /** @var array<string, Collection<string, Note>> */
    private array $loaded = [];

    public function __construct(private Filesystem $files) {}

    public function hasArea(string $area): bool
    {
        return $this->files->exists($this->path($area."/{$area}.md"));
    }

    public function areaUrl(string $area): string
    {
        return $this->hasArea($area) ? route('vault', ['area' => $area]) : route('canvas').'#'.$area;
    }

    public function noteUrl(string $area, string $slug): string
    {
        return $slug === $area
            ? route('vault', ['area' => $area])
            : route('vault', ['area' => $area, 'note' => $slug]);
    }

    /**
     * @return Collection<string, Note>
     */
    public function notes(string $area): Collection
    {
        if (isset($this->loaded[$area])) {
            return $this->loaded[$area];
        }

        if (! $this->hasArea($area)) {
            return $this->loaded[$area] = collect();
        }

        $raw = collect($this->files->files($this->path($area)))
            ->filter(fn ($file) => $file->getExtension() === 'md' && ! str_starts_with($file->getFilename(), '_'))
            ->mapWithKeys(fn ($file) => [$file->getFilenameWithoutExtension() => $this->files->get($file->getPathname())]);

        // [[links]] may name a note by file name or by its title, like Obsidian.
        $linkTargets = [];

        foreach ($raw as $slug => $contents) {
            $linkTargets[$this->linkKey($slug)] = $slug;

            if (isset($this->splitFrontmatter($contents)[0]['title'])) {
                $linkTargets[$this->linkKey($this->splitFrontmatter($contents)[0]['title'])] ??= $slug;
            }
        }

        return $this->loaded[$area] = $raw
            ->map(fn (string $contents, string $slug) => $this->parse($area, $slug, $contents, $linkTargets))
            ->sortBy([['order', 'asc'], ['title', 'asc']]);
    }

    public function note(string $area, string $slug): ?Note
    {
        return $this->notes($area)->get($slug);
    }

    /**
     * @return Collection<string, Note>
     */
    public function backlinks(Note $note): Collection
    {
        return $this->notes($note->area)
            ->filter(fn (Note $other) => $other->slug !== $note->slug && in_array($note->slug, $other->links, true));
    }

    /**
     * @return list<string>
     */
    public function tags(string $area): array
    {
        return $this->notes($area)->flatMap(fn (Note $note) => $note->tags)->unique()->values()->all();
    }

    /**
     * @param  array<string, string>  $linkTargets  slugged file name or title => note slug
     */
    private function parse(string $area, string $slug, string $raw, array $linkTargets): Note
    {
        [$frontmatter, $markdown] = $this->splitFrontmatter($raw);

        $links = [];
        $markdown = preg_replace_callback('/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/', function (array $match) use ($area, $linkTargets, &$links): string {
            $target = $linkTargets[$this->linkKey($match[1])] ?? null;
            $label = $match[2] ?? $match[1];

            if ($target === null) {
                return $label;
            }

            $links[] = $target;

            return '['.$label.']('.$this->noteUrl($area, $target).')';
        }, $markdown);

        $html = Str::markdown($markdown, [
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
        ]);

        $html = $this->renderCallouts($this->renderHighlights($html));
        [$html, $headings] = $this->addHeadingIds($html);
        [$titleHtml, $bodyHtml] = $this->splitTitle($html, e($frontmatter['title'] ?? Str::headline($slug)));

        return new Note(
            area: $area,
            slug: $slug,
            title: $frontmatter['title'] ?? Str::headline($slug),
            order: (int) ($frontmatter['order'] ?? 999),
            properties: array_diff_key($frontmatter, array_flip(self::HIDDEN_PROPERTIES)),
            tags: isset($frontmatter['tags']) ? array_values(array_filter(array_map('trim', explode(',', $frontmatter['tags'])))) : [],
            titleHtml: $titleHtml,
            bodyHtml: $bodyHtml,
            headings: $headings,
            links: array_values(array_unique($links)),
            display: $frontmatter['display'] ?? null,
            group: $frontmatter['group'] ?? null,
            graph: $frontmatter['graph'] ?? null,
        );
    }

    /**
     * The "key: value" properties at the top of a Markdown file.
     *
     * @return array<string, string>
     */
    public function frontmatter(string $raw): array
    {
        return $this->splitFrontmatter($raw)[0];
    }

    /**
     * "dejunkyp.com", "Dejunkyp com" and "dejunkyp-com" all name the same note.
     */
    private function linkKey(string $name): string
    {
        return Str::slug(preg_replace('/[^\pL\pN]+/u', ' ', $name));
    }

    /**
     * Reads simple "key: value" frontmatter between --- lines.
     *
     * @return array{0: array<string, string>, 1: string}
     */
    private function splitFrontmatter(string $raw): array
    {
        if (! preg_match('/\A---\R(.*?)\R---\R?(.*)\z/su', $raw, $match)) {
            return [[], $raw];
        }

        $frontmatter = [];

        foreach (preg_split('/\R/u', $match[1]) as $line) {
            if (str_contains($line, ':')) {
                [$key, $value] = explode(':', $line, 2);
                $frontmatter[trim($key)] = trim($value);
            }
        }

        return [$frontmatter, $match[2]];
    }

    /**
     * Obsidian ==highlight== becomes <mark>.
     */
    private function renderHighlights(string $html): string
    {
        return preg_replace('/==([^=<>\n]+)==/', '<mark>$1</mark>', $html);
    }

    /**
     * Obsidian "> [!type] title" blockquotes become callouts.
     */
    private function renderCallouts(string $html): string
    {
        return preg_replace(
            '/<blockquote>\s*<p>\[!(\w+)\][ \t]*([^\n<]*)\n?/',
            '<blockquote class="callout callout--$1"><p class="callout__title">$2</p><p>',
            $html,
        );
    }

    /**
     * @return array{0: string, 1: list<array{level: int, text: string, id: string}>}
     */
    private function addHeadingIds(string $html): array
    {
        $headings = [];

        $html = preg_replace_callback('/<h([1-3])>(.*?)<\/h\1>/s', function (array $match) use (&$headings): string {
            $text = html_entity_decode(strip_tags($match[2]), ENT_QUOTES);
            $id = Str::slug($text) ?: 'section-'.(count($headings) + 1);
            $headings[] = ['level' => (int) $match[1], 'text' => $text, 'id' => $id];

            return "<h{$match[1]} id=\"{$id}\">{$match[2]}</h{$match[1]}>";
        }, $html);

        return [$html, $headings];
    }

    /**
     * Pulls the first h1 out so the theme can place properties under it.
     *
     * @return array{0: string, 1: string}
     */
    private function splitTitle(string $html, string $fallbackTitle): array
    {
        if (preg_match('/\A\s*<h1[^>]*>(.*?)<\/h1>(.*)\z/s', $html, $match)) {
            return [$match[1], $match[2]];
        }

        return [$fallbackTitle, $html];
    }

    private function path(string $relative = ''): string
    {
        return rtrim(config('content.path'), '/\\').($relative === '' ? '' : DIRECTORY_SEPARATOR.$relative);
    }
}
