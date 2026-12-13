<?php

namespace App\Content;

use Illuminate\Filesystem\Filesystem;

/**
 * Where you pinned Awesome links' islands by hand on /edit/links (each
 * island's top-left corner on the canvas), kept in links/_placement.json
 * next to the link notes. Islands not pinned are placed for you.
 */
class TreasurePlacement
{
    private const FILE = 'links/_placement.json';

    public function __construct(private Filesystem $files) {}

    /**
     * @return array{islands: array<string, array{x: int, y: int}>}
     */
    public function all(): array
    {
        $saved = $this->files->exists($this->path()) ? json_decode($this->files->get($this->path()), true) : null;

        return ['islands' => $this->spots($saved['islands'] ?? [])];
    }

    /**
     * @param  array{islands: array<string, array{x: int|float, y: int|float}>}  $placement
     */
    public function save(array $placement): void
    {
        $this->files->put($this->path(), json_encode([
            'islands' => $this->spots($placement['islands']),
        ], JSON_PRETTY_PRINT | JSON_FORCE_OBJECT | JSON_UNESCAPED_SLASHES)."\n");
    }

    /**
     * @param  mixed  $spots
     * @return array<string, array{x: int, y: int}>
     */
    private function spots($spots): array
    {
        if (! is_array($spots)) {
            return [];
        }

        return collect($spots)
            ->filter(fn ($spot, $slug) => is_string($slug) && is_array($spot) && is_numeric($spot['x'] ?? null) && is_numeric($spot['y'] ?? null))
            ->map(fn (array $spot) => ['x' => (int) round($spot['x']), 'y' => (int) round($spot['y'])])
            ->sortKeys()
            ->all();
    }

    private function path(): string
    {
        return rtrim(config('content.path'), '/\\').DIRECTORY_SEPARATOR.self::FILE;
    }
}
