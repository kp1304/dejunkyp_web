<?php

namespace App\Http\Controllers;

use App\Content\SiteCanvas;
use App\Content\SiteContent;
use App\Content\SiteGraph;
use App\Content\SkillTree;
use App\Content\SongMap;
use App\Content\Vault;
use App\Themes\ThemeManager;
use Illuminate\Contracts\View\View;
use Illuminate\Http\Request;

class VaultController extends Controller
{
    /**
     * Show one note of a site area's vault in the active theme.
     */
    public function __invoke(Request $request, Vault $vault, SiteGraph $graph, SiteContent $content, ThemeManager $themes, SongMap $songMap, SkillTree $skillTree, SiteCanvas $canvas, string $area, ?string $note = null): View
    {
        $current = $vault->note($area, $note ?? $area);

        abort_if($current === null || ($note !== null && $current->isIndex()), 404);

        $settings = $themes->settings();
        $design = $settings['areas'][$area] ?? [];
        $layout = $design['layout'] ?? 'notes';

        $filters = $layout === 'songmap' ? $songMap->filters($request->query()) : [];
        $songs = $layout === 'songmap' ? $songMap->songs($area, $filters) : collect();
        $song = $songs->get($current->slug);

        $skillFilter = $request->query('skill');
        $tree = $layout === 'skilltree' ? $skillTree->build($area, is_string($skillFilter) ? $skillFilter : null) : null;

        return view($themes->view($layout === 'notes' ? 'vault' : "vault-{$layout}"), [
            'area' => $area,
            'note' => $current,
            'notes' => $vault->notes($area),
            'backlinks' => $vault->backlinks($current),
            'tags' => $vault->tags($area),
            'areas' => collect($content->nodes())->map(fn (array $node, string $slug) => [
                'title' => $node['title'],
                'url' => $vault->areaUrl($slug),
            ]),
            'servers' => $content->servers(),
            'canvasNodes' => $canvas->nodes(),
            'settings' => $settings,
            'graph' => $graph->build(),
            'graphCurrent' => $graph->nodeId($current),
            'graphLayout' => collect($settings['nodes'])->map(fn (array $node) => [$node['x'], $node['y']]),
            'vault' => $vault,
            'columns' => $design['columns'] ?? [],
            'songs' => $songs,
            'song' => $song,
            'closeSongs' => $song ? $songMap->closeTo($song, $songs) : collect(),
            'filters' => $filters,
            'tree' => $tree,
            'post' => $tree['posts'][$current->slug] ?? null,
            'skillTree' => $skillTree,
        ]);
    }
}
