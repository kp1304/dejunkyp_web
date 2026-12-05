<?php

namespace App\Content;

use Illuminate\Filesystem\Filesystem;

/**
 * Where you pinned treasures and stops by hand on /edit/links, kept in
 * links/_placement.json next to the link notes. Anything not pinned is
 * placed by the trail planner as usual.
 */
class TreasurePlacement
{
    private const FILE = 'links/_placement.json';

    public function __construct(private Filesystem $files) {}

    /**
     * @return array{treasures: array<string, array{x: int, y: int}>, stops: array<string, array{x: int, y: int}>}
     */
    public function all(): array
    {
        $saved = $this->files->exists($this->path()) ? json_decode($this->files->get($this->path()), true) : null;

        return [
            'treasures' => $this->spots($saved['treasures'] ?? []),
            'stops' => $this->spots($saved['stops'] ?? []),
        ];
    }

    /**
     * @param  array{treasures: array<string, array{x: int|float, y: int|float}>, stops: array<string, array{x: int|float, y: int|float}>}  $placement
     */
    public function save(array $placement): void
    {
        $this->files->put($this->path(), json_encode([
            'treasures' => $this->spots($placement['treasures']),
            'stops' => $this->spots($placement['stops']),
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
