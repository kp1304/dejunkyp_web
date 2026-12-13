<?php

namespace Tests\Feature\Http\Controllers;

use Tests\TestCase;

class CanvasControllerTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    public function test_home_page_renders_every_content_note_in_the_default_theme(): void
    {
        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('data-theme="night-wires"', false);
        $response->assertSeeText(['About me', 'Projects', 'Music', 'Blog', 'Awesome links']);
    }

    public function test_notes_open_their_vault_only_when_the_area_has_notes(): void
    {
        config(['content.path' => base_path('tests/Fixtures/content')]);

        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('href="'.route('vault', ['area' => 'about']).'"', false);
        $response->assertDontSee('href="'.url('/projects').'"', false);
    }

    public function test_home_page_puts_an_island_per_category_with_a_stop_per_link_on_the_canvas(): void
    {
        config(['content.path' => base_path('tests/Fixtures/content')]);

        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('data-island="tools"', false);
        $response->assertSee('data-island="games"', false);
        $response->assertSeeText('[TOOLS]');
        $response->assertSee('data-url="https://www.beta.example/page"', false);
        $response->assertSee('aria-label="Tools, stop 2: Delta"', false);
        $response->assertSee('data-sign', false);
    }

    public function test_awesome_links_has_no_note_and_its_x_mark_stands_in_for_it(): void
    {
        config(['content.path' => base_path('tests/Fixtures/content')]);

        $response = $this->get('/');

        $response->assertOk();
        $response->assertDontSee('nw-note--treasure', false);
        $response->assertSee('class="nw-x"', false);
        $response->assertSeeInOrder(['data-treasure', 'data-node="links"'], false);
        $response->assertSeeInOrder(['data-island="tools"', 'data-island="games"', 'data-island="misc"'], false);
    }

    public function test_link_text_is_escaped_on_the_canvas(): void
    {
        config(['content.path' => base_path('tests/Fixtures/content')]);

        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('data-why="Beta &lt;b&gt;bold&lt;/b&gt; reason."', false);
        $response->assertDontSee('Beta <b>bold</b>', false);
    }

    public function test_area_pages_keep_the_islands_on_the_canvas_behind_their_window(): void
    {
        config(['content.path' => base_path('tests/Fixtures/content')]);

        $response = $this->get(route('vault', ['area' => 'about']));

        $response->assertOk();
        $response->assertSee('data-island="tools"', false);
    }

    public function test_home_page_has_no_islands_without_links(): void
    {
        config(['content.path' => base_path('tests/Fixtures/missing')]);

        $response = $this->get('/');

        $response->assertOk();
        $response->assertDontSee('data-isles', false);
        $response->assertDontSee('data-sign', false);
    }

    public function test_switch_lights_only_the_ports_a_note_is_plugged_into(): void
    {
        config(['themes.themes.night-wires.switch.ports' => 4]);
        config(['themes.themes.night-wires.nodes.projects.port' => 1]);
        config(['themes.themes.night-wires.nodes.blog.port' => 2]);

        $response = $this->get('/');

        $response->assertOk();
        $response->assertSeeTextInOrder(['Port 1 connected', 'Port 2 connected', 'Port 3 empty', 'Port 4 empty']);
        $response->assertDontSeeText('Port 5');
    }

    public function test_theme_without_its_own_canvas_view_falls_back_to_the_default_theme_view(): void
    {
        config(['themes.themes.paper' => [
            ...config('themes.themes.night-wires'),
            'name' => 'Paper',
        ]]);

        $response = $this->get('/?theme=paper');

        $response->assertOk();
        $response->assertSee('data-theme="paper"', false);
        $response->assertSeeText('About me');
    }
}
