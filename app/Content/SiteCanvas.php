<?php

namespace App\Content;

/**
 * The notes on the home canvas, each linked to its area's vault when the
 * area has one. Shared by the canvas page and the vault pages, which keep
 * the live canvas behind their window.
 */
class SiteCanvas
{
    public function __construct(private SiteContent $content, private Vault $vault) {}

    /**
     * @return array<string, array{title: string, summary: string, url: ?string}>
     */
    public function nodes(): array
    {
        return collect($this->content->nodes())->map(fn (array $node, string $slug) => [
            ...$node,
            'url' => $this->vault->hasArea($slug) ? $this->vault->areaUrl($slug) : null,
        ])->all();
    }
}
