<?php

namespace Tests\Feature;

use App\Content\TreasureLink;
use App\Content\TreasureLinks;
use Tests\TestCase;

class TreasureLinksTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config(['content.path' => base_path('tests/Fixtures/content')]);
    }

    public function test_links_group_into_categories_in_order_of_their_first_link(): void
    {
        $categories = app(TreasureLinks::class)->categories();

        $this->assertSame(['tools', 'games', 'misc'], array_column($categories, 'slug'));
        $this->assertSame(['Tools', 'Games', 'Misc'], array_column($categories, 'name'));
        $this->assertSame(['Beta', 'Delta'], array_map(fn (TreasureLink $link) => $link->title, $categories[0]['links']));
    }

    public function test_link_without_a_category_lands_in_misc(): void
    {
        $misc = app(TreasureLinks::class)->categories()[2];

        $this->assertSame(['Gamma'], array_map(fn (TreasureLink $link) => $link->title, $misc['links']));
    }

    public function test_skips_templates_and_links_that_are_not_web_addresses(): void
    {
        $titles = collect(app(TreasureLinks::class)->categories())
            ->flatMap(fn (array $category) => $category['links'])
            ->map(fn (TreasureLink $link) => $link->title)
            ->all();

        $this->assertNotContains('Broken', $titles);
        $this->assertNotContains('Template', $titles);
    }

    public function test_reads_host_why_and_helped_from_the_note(): void
    {
        [$beta, $delta] = app(TreasureLinks::class)->categories()[0]['links'];

        $this->assertSame('beta.example', $beta->host);
        $this->assertSame('Beta <b>bold</b> reason.', $beta->why);
        $this->assertTrue($beta->helped);
        $this->assertFalse($delta->helped);
    }

    public function test_returns_no_categories_without_a_links_folder(): void
    {
        config(['content.path' => base_path('tests/Fixtures/missing')]);

        $this->assertSame([], app(TreasureLinks::class)->categories());
    }
}
