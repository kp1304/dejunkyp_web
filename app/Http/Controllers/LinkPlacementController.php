<?php

namespace App\Http\Controllers;

use App\Content\SiteCanvas;
use App\Content\SiteContent;
use App\Content\SiteGraph;
use App\Content\TreasurePlacement;
use App\Http\Requests\SaveLinkPlacementRequest;
use App\Themes\ThemeManager;
use Illuminate\Contracts\View\View;
use Illuminate\Http\JsonResponse;

class LinkPlacementController extends Controller
{
    /**
     * The home canvas in edit mode: drag treasures and stops to pin them.
     */
    public function edit(ThemeManager $themes, SiteContent $content, SiteCanvas $canvas, SiteGraph $graph): View
    {
        return view($themes->view('canvas'), [
            'nodes' => $canvas->nodes(),
            'servers' => $content->servers(),
            'settings' => $themes->settings(),
            'graph' => $graph->build(),
            'editing' => true,
        ]);
    }

    /**
     * Save every pin; anything left out is placed by the planner again.
     */
    public function update(SaveLinkPlacementRequest $request, TreasurePlacement $placement): JsonResponse
    {
        $placement->save($request->safe()->only(['treasures', 'stops']));

        return response()->json($placement->all());
    }
}
