<?php

namespace App\Http\Controllers;

use App\Content\SiteContent;
use App\Content\Vault;
use App\Themes\ThemeManager;
use Illuminate\Contracts\View\View;

class CanvasController extends Controller
{
    /**
     * Show the infinite canvas home page in the active theme.
     */
    public function __invoke(ThemeManager $themes, SiteContent $content, Vault $vault): View
    {
        return view($themes->view('canvas'), [
            'nodes' => collect($content->nodes())->map(fn (array $node, string $slug) => [
                ...$node,
                'url' => $vault->hasArea($slug) ? $vault->areaUrl($slug) : null,
            ])->all(),
            'servers' => $content->servers(),
            'settings' => $themes->settings(),
        ]);
    }
}
