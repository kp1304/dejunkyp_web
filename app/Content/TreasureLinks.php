<?php

namespace App\Content;

use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Str;

/**
 * Awesome links: one Markdown file per link in the vault's links folder,
 * grouped by category into treasures. There is no links.md index on
 * purpose, so the area never opens a window: it lives on the canvas.
 */
class TreasureLinks
{
    private const FOLDER = 'links';

    /** @var ?list<array{slug: string, name: string, links: list<TreasureLink>}> */
    private ?array $loaded = null;

    public function __construct(private Filesystem $files, private Vault $vault) {}

    /**
     * Categories in the order of their first link, each with its links in trail order.
     *
     * @return list<array{slug: string, name: string, links: list<TreasureLink>}>
     */
    public function categories(): array
    {
        return $this->loaded ??= collect($this->links())
            ->groupBy(fn (TreasureLink $link) => Str::slug($link->category))
            ->map(fn ($links, string $slug) => [
                'slug' => $slug,
                'name' => $links->first()->category,
                'links' => $links->values()->all(),
            ])
            ->values()
            ->all();
    }

    /**
     * @return list<TreasureLink>
     */
    private function links(): array
    {
        $folder = rtrim(config('content.path'), '/\\').DIRECTORY_SEPARATOR.self::FOLDER;

        if (! $this->files->isDirectory($folder)) {
            return [];
        }

        return collect($this->files->files($folder))
            ->filter(fn ($file) => $file->getExtension() === 'md' && ! str_starts_with($file->getFilename(), '_'))
            ->map(function ($file): ?TreasureLink {
                $properties = $this->vault->frontmatter($this->files->get($file->getPathname()));
                $url = $properties['link'] ?? '';

                if (! Note::isUrl($url)) {
                    return null;
                }

                $slug = $file->getFilenameWithoutExtension();

                return new TreasureLink(
                    slug: $slug,
                    title: $properties['title'] ?? Str::headline($slug),
                    url: $url,
                    host: Str::after((string) parse_url($url, PHP_URL_HOST), 'www.'),
                    why: $properties['why'] ?? '',
                    category: ($properties['category'] ?? '') !== '' ? $properties['category'] : 'Misc',
                    order: (int) ($properties['order'] ?? 999),
                    helped: in_array(strtolower($properties['helped'] ?? ''), ['yes', 'true'], true),
                );
            })
            ->filter()
            ->sortBy([['order', 'asc'], ['title', 'asc']])
            ->values()
            ->all();
    }
}
