<?php

namespace App\Content;

/**
 * One song from the Music vault, placed on the song map.
 */
final readonly class Song
{
    /**
     * @param  array<string, string>  $traits  trait key => chosen value, e.g. ['pull' => 'lyric']
     */
    public function __construct(
        public string $slug,
        public string $title,
        public ?string $latin,
        public ?string $artist,
        public ?string $artistLatin,
        public ?string $lang,
        public array $traits,
        public ?string $link,
        public ?string $youtubeId,
        public float $x,
        public float $y,
        public bool $matchesFilters,
    ) {}

    /**
     * The title in Latin letters when it has one, for small spots like lists.
     */
    public function shortTitle(): string
    {
        return $this->latin ?? $this->title;
    }

    public function shortArtist(): ?string
    {
        return $this->artistLatin ?? $this->artist;
    }
}
