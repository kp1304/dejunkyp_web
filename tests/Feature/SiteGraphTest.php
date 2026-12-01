<?php

namespace Tests\Feature;

use App\Content\SiteGraph;
use App\Content\Vault;
use Tests\TestCase;

class SiteGraphTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config(['content.path' => base_path('tests/Fixtures/content')]);
    }

    public function test_collapsed_area_shows_as_its_node_only(): void
    {
        $graph = app(SiteGraph::class)->build();
        $ids = array_column($graph['nodes'], 'id');

        $this->assertContains('music', $ids);
        $this->assertEmpty(array_filter($ids, fn (string $id): bool => str_starts_with($id, 'music/')));
        $this->assertContains(['pc', 'music'], $graph['edges']);
    }

    public function test_other_areas_still_show_their_notes(): void
    {
        $ids = array_column(app(SiteGraph::class)->build()['nodes'], 'id');

        $this->assertContains('about/games', $ids);
    }

    public function test_note_in_a_collapsed_area_points_at_the_area_node(): void
    {
        $vault = app(Vault::class);
        $graph = app(SiteGraph::class);

        $this->assertSame('music', $graph->nodeId($vault->note('music', 'first-song')));
        $this->assertSame('about/games', $graph->nodeId($vault->note('about', 'games')));
    }
}
