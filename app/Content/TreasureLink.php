<?php

namespace App\Content;

/**
 * One awesome link: a stop on its category's treasure trail.
 */
final readonly class TreasureLink
{
    public function __construct(
        public string $slug,
        public string $title,
        public string $url,
        public string $host,
        public string $why,
        public string $category,
        public int $order,
        public bool $helped,
    ) {}
}
