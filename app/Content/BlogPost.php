<?php

namespace App\Content;

use Carbon\CarbonImmutable;

/**
 * One Blog note as a node of the skill tree: what it is worth in EXP and
 * where dejunkyp stood once it was posted.
 */
final readonly class BlogPost
{
    /**
     * @param  list<string>  $skills  skill keys this post trains, one or two
     * @param  list<array{text: string, id: string}>  $objectives  the post's ## headings
     * @param  list<array{skill: string, exp: int, level: int}>  $gains  EXP each skill got from this post
     */
    public function __construct(
        public string $slug,
        public string $title,
        public ?CarbonImmutable $date,
        public int $minutes,
        public int $exp,
        public array $skills,
        public string $excerpt,
        public array $objectives,
        public array $gains,
        public int $totalAfter,
        public int $levelAfter,
        public bool $leveledUp,
        public float $x,
        public float $y,
        public bool $labelAbove,
        public bool $matchesFilter,
    ) {}

    public function isMixed(): bool
    {
        return count($this->skills) > 1;
    }

    public function shortDate(): string
    {
        return $this->date?->format('j M') ?? 'no date';
    }

    public function longDate(): string
    {
        return $this->date?->format('j M Y') ?? 'no date';
    }
}
