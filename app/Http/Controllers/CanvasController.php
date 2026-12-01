<?php

namespace App\Http\Controllers;

use App\Content\SiteCanvas;
use App\Content\SiteContent;
use App\Content\SiteGraph;
use App\Themes\ThemeManager;
use Illuminate\Contracts\View\View;

class CanvasController extends Controller
{
    /**
     * Show the infinite canvas home page in the active theme.
     */
    public function __invoke(ThemeManager $themes, SiteContent $content, SiteCanvas $canvas, SiteGraph $graph): View
    {
        return view($themes->view('canvas'), [
            'nodes' => $canvas->nodes(),
            'servers' => $content->servers(),
            'settings' => $themes->settings(),
            'graph' => $graph->build(),
        ]);
    }
}
