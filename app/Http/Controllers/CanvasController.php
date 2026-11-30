<?php

namespace App\Http\Controllers;

use App\Content\SiteContent;
use App\Themes\ThemeManager;
use Illuminate\Contracts\View\View;

class CanvasController extends Controller
{
    /**
     * Show the infinite canvas home page in the active theme.
     */
    public function __invoke(ThemeManager $themes, SiteContent $content): View
    {
        return view($themes->view('canvas'), [
            'nodes' => $content->nodes(),
            'servers' => $content->servers(),
            'settings' => $themes->settings(),
        ]);
    }
}
