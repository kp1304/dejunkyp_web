<?php

namespace App\Content;

use Illuminate\Support\Collection;

/**
 * Places Music notes on a circle by five plain words, no scores:
 * "pulls me in" (lyric up, vibe down) and "carried by" (voice left,
 * instrument right) pick the spot; energy, mood and feel are shown
 * on the dot itself by the theme.
 */
class SongMap
{
    /**
     * Trait key => the frontmatter property it reads, its allowed values and the fallback.
     *
     * @var array<string, array{property: string, values: list<string>, default: string}>
     */
    public const TRAITS = [
        'pull' => ['property' => 'pulls me in', 'values' => ['lyric', 'both', 'vibe'], 'default' => 'both'],
        'carry' => ['property' => 'carried by', 'values' => ['voice', 'both', 'instrument'], 'default' => 'both'],
        'energy' => ['property' => 'energy', 'values' => ['calm', 'medium', 'intense'], 'default' => 'medium'],
        'mood' => ['property' => 'mood', 'values' => ['bright', 'mixed', 'dark'], 'default' => 'mixed'],
        'feel' => ['property' => 'feel', 'values' => ['simple', 'complex'], 'default' => 'simple'],
    ];

    /**
     * Distance from the centre, in percent of the map, for a song that picks a side.
     */
    private const STEP = 22.0;

    /**
     * How far, in percent of the map, a zone's songs may spread from the zone's
     * centre. Zone centres are STEP apart, so zones never run into each other.
     */
    private const ZONE_RADIUS = 9.5;

    /**
     * Gap between neighbouring songs in a zone while there is room for it.
     */
    private const SPACING = 3.2;

    public function __construct(private Vault $vault) {}

    /**
     * Only the filters that name a known trait and one of its values.
     *
     * @param  array<string, mixed>  $query
     * @return array<string, string>
     */
    public function filters(array $query): array
    {
        return collect(self::TRAITS)
            ->map(fn (array $trait, string $key) => $query[$key] ?? null)
            ->map(fn ($value) => is_string($value) ? strtolower(trim($value)) : null)
            ->filter(fn (?string $value, string $key) => in_array($value, self::TRAITS[$key]['values'], true))
            ->all();
    }

    /**
     * @param  array<string, string>  $filters
     * @return Collection<string, Song>
     */
    public function songs(string $area, array $filters = []): Collection
    {
        // File order (by slug) decides each song's place in its zone, so adding
        // a song never moves the ones already there.
        $notes = $this->vault->notes($area)
            ->reject(fn (Note $note) => $note->isIndex())
            ->sortKeys();

        $zoneOf = fn (Note $note): string => implode('+', array_slice($this->traits($note), 0, 2));
        $zoneSizes = $notes->countBy($zoneOf)->all();
        $zoneSeen = [];

        return $notes
            ->map(function (Note $note) use ($filters, $zoneOf, $zoneSizes, &$zoneSeen): Song {
                $traits = $this->traits($note);
                $zone = $zoneOf($note);
                $nth = $zoneSeen[$zone] = ($zoneSeen[$zone] ?? -1) + 1;
                [$x, $y] = $this->position($traits, $nth, $zoneSizes[$zone]);
                $link = $note->properties['link'] ?? null;
                $link = $link !== null && Note::isUrl($link) ? $link : null;

                return new Song(
                    slug: $note->slug,
                    title: $note->title,
                    latin: $note->properties['latin'] ?? null,
                    artist: $note->properties['artist'] ?? null,
                    artistLatin: $note->properties['artist latin'] ?? null,
                    lang: $this->lang($note->properties['lang'] ?? null),
                    traits: $traits,
                    link: $link,
                    youtubeId: $link !== null ? $this->youtubeId($link) : null,
                    x: $x,
                    y: $y,
                    matchesFilters: collect($filters)->every(fn (string $value, string $key) => $traits[$key] === $value),
                );
            });
    }

    /**
     * Songs that share the most words with the given one: the two map
     * axes count double, energy, mood and feel count once.
     *
     * @param  Collection<string, Song>  $songs
     * @return Collection<int, Song>
     */
    public function closeTo(Song $song, Collection $songs, int $limit = 3): Collection
    {
        $weights = ['pull' => 2, 'carry' => 2, 'energy' => 1, 'mood' => 1, 'feel' => 1];

        return $songs
            ->reject(fn (Song $other) => $other->slug === $song->slug)
            ->sortBy(fn (Song $other) => collect($weights)->sum(fn (int $weight, string $key) => $other->traits[$key] === $song->traits[$key] ? 0 : $weight))
            ->take($limit)
            ->values();
    }

    /**
     * @return array<string, string>
     */
    private function traits(Note $note): array
    {
        return collect(self::TRAITS)->map(function (array $trait) use ($note): string {
            $value = strtolower(trim($note->properties[$trait['property']] ?? ''));

            return in_array($value, $trait['values'], true) ? $value : $trait['default'];
        })->all();
    }

    /**
     * Percent position inside the map. Songs in the same zone spiral out
     * from its centre and squeeze closer together when the zone fills up,
     * so a crowded zone never spills into its neighbours.
     *
     * @param  array<string, string>  $traits
     * @return array{0: float, 1: float}
     */
    private function position(array $traits, int $nth, int $zoneSize): array
    {
        $side = ['lyric' => -1, 'voice' => -1, 'both' => 0, 'vibe' => 1, 'instrument' => 1];
        $spacing = $zoneSize > 1 ? min(self::SPACING, self::ZONE_RADIUS / sqrt($zoneSize - 1)) : 0;
        $spread = $spacing * sqrt($nth);
        $angle = $nth * 2.4;

        $dx = $side[$traits['carry']] * self::STEP + cos($angle) * $spread;
        $dy = $side[$traits['pull']] * self::STEP + sin($angle) * $spread;

        return [round(50 + $dx, 2), round(50 + $dy, 2)];
    }

    /**
     * An optional "lang: ja" so screen readers read the title in the right voice.
     */
    private function lang(?string $value): ?string
    {
        return $value !== null && preg_match('/\A[a-z]{2,3}(-[A-Za-z0-9]{2,8})*\z/', $value) ? $value : null;
    }

    /**
     * The video id from a YouTube or YouTube Music link, for the click-to-load player.
     */
    private function youtubeId(string $link): ?string
    {
        $pattern = '#\Ahttps://(?:(?:www|music|m)\.)?(?:youtube\.com/(?:watch\?(?:.*&)?v=|shorts/|live/|embed/)|youtu\.be/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])#';

        return preg_match($pattern, $link, $match) ? $match[1] : null;
    }
}
