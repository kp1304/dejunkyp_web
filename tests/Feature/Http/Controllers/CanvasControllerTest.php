<?php

namespace Tests\Feature\Http\Controllers;

use App\Content\SiteContent;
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

    public function test_pc_and_switch_count_only_online_servers(): void
    {
        $this->instance(SiteContent::class, new class extends SiteContent
        {
            public function servers(): array
            {
                return [
                    ['name' => 'alpha', 'online' => true],
                    ['name' => 'beta', 'online' => false],
                    ['name' => 'gamma', 'online' => true],
                ];
            }
        });

        $response = $this->get('/');

        $response->assertOk();
        $response->assertSeeText('homelab: 2/3 up');
        $response->assertSeeText('switch 2/3 up');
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
