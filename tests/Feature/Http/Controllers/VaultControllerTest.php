<?php

namespace Tests\Feature\Http\Controllers;

use Tests\TestCase;

class VaultControllerTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();

        config(['content.path' => base_path('tests/Fixtures/content')]);
    }

    public function test_area_index_renders_its_note_with_properties_in_file_order(): void
    {
        $response = $this->get('/about');

        $response->assertOk();
        $response->assertSee('<mark>D</mark>e<mark>J</mark>un<mark>K</mark>y<mark>P</mark>', false);
        $response->assertSeeInOrder(['motto', 'Fixture motto', 'tags', '#gamer', '#helper', 'used to be', 'Fixture moderator']);
    }

    public function test_vault_window_shares_its_transition_name_with_its_canvas_note(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertSee('view-transition-name: area-about', false);

        $response = $this->get('/about')
            ->assertOk()
            ->assertSee('<div data-area-window="about" class="nv-app" style="view-transition-name: area-about">', false)
            ->assertSee('href="'.route('canvas').'#about"', false);

        $this->assertSame(1, substr_count($response->getContent(), 'view-transition-name: area-about'));
    }

    public function test_vault_window_floats_on_the_live_canvas(): void
    {
        $this->get('/about')
            ->assertOk()
            ->assertSee('data-canvas', false)
            ->assertSee('class="nw-dock nw-chrome--behind"', false)
            ->assertSee('view-transition-name: area-music', false)
            ->assertSee('class="nw-note nw-note--tangle is-open"', false);
    }

    public function test_wikilinks_link_to_existing_notes_and_stay_plain_text_otherwise(): void
    {
        $response = $this->get('/about');

        $response->assertOk();
        $response->assertSee('<a href="'.route('vault', ['area' => 'about', 'note' => 'games']).'">games</a>', false);
        $response->assertSeeText('Missing note');
        $response->assertDontSee('/about/missing-note');
    }

    public function test_obsidian_callout_renders_as_a_callout_block(): void
    {
        $response = $this->get('/about');

        $response->assertOk();
        $response->assertSee('<blockquote class="callout callout--quote"><p class="callout__title">motto</p>', false);
    }

    public function test_wikilink_can_name_a_note_by_its_title(): void
    {
        $response = $this->get('/about/games');

        $response->assertOk();
        $response->assertSee('<a href="'.route('vault', ['area' => 'about']).'">About me</a>', false);
    }

    public function test_wikilink_with_a_dotted_title_reaches_its_note(): void
    {
        $response = $this->get('/about');

        $response->assertOk();
        $response->assertSee('<a href="'.route('vault', ['area' => 'about', 'note' => 'example-com']).'">example.com</a>', false);
    }

    public function test_link_property_renders_as_a_clickable_short_url(): void
    {
        $response = $this->get('/about/example-com');

        $response->assertOk();
        $response->assertSee('href="https://example.com/page"', false);
        $response->assertSeeText('example.com/page');
    }

    public function test_grouped_notes_are_listed_under_their_group_in_the_sidebar(): void
    {
        $response = $this->get('/about');

        $response->assertOk();
        $response->assertSeeInOrder(['Games', 'Fixture group', 'example.com']);
        $response->assertDontSee('<dt>group</dt>', false);
    }

    public function test_note_page_lists_notes_that_link_to_it(): void
    {
        $response = $this->get('/about/games');

        $response->assertOk();
        $response->assertSeeText('Fixture games');
        $response->assertSeeInOrder(['Linked mentions', 'About me']);
    }

    public function test_theme_can_show_an_area_as_a_database_table(): void
    {
        config(['themes.themes.night-wires.areas.about' => ['layout' => 'database', 'columns' => ['link', 'motto']]]);

        $response = $this->get('/about/example-com');

        $response->assertOk();
        $response->assertSeeInOrder(['FROM</span> about', 'fixture_group', 'example.com', 'example.com/page'], false);
        $response->assertSee('<span class="nd-null">NULL</span>', false);
        $response->assertSee('<tr class="is-current">', false);
    }

    public function test_unknown_note_returns_404(): void
    {
        $response = $this->get('/about/does-not-exist');

        $response->assertNotFound();
    }

    public function test_index_note_is_not_reachable_under_its_own_slug(): void
    {
        $response = $this->get('/about/about');

        $response->assertNotFound();
    }

    public function test_area_without_notes_returns_404(): void
    {
        $response = $this->get('/projects');

        $response->assertNotFound();
    }

    public function test_path_that_is_not_a_site_area_returns_404(): void
    {
        $response = $this->get('/not-an-area');

        $response->assertNotFound();
    }
}
