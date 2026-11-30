<?php

namespace Tests\Feature\Http\Middleware;

use Tests\TestCase;

class ResolveThemeTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();

        config(['themes.themes.paper' => [
            ...config('themes.themes.night-wires'),
            'name' => 'Paper',
        ]]);
    }

    public function test_valid_theme_query_is_used_and_remembered_in_a_cookie(): void
    {
        $response = $this->get('/?theme=paper');

        $response->assertOk();
        $response->assertSee('data-theme="paper"', false);
        $response->assertCookie('site_theme', 'paper');
    }

    public function test_remembered_theme_cookie_is_used_on_a_later_visit(): void
    {
        $response = $this->withCookie('site_theme', 'paper')->get('/');

        $response->assertOk();
        $response->assertSee('data-theme="paper"', false);
    }

    public function test_unknown_theme_falls_back_to_the_default_and_is_not_remembered(): void
    {
        $response = $this->get('/?theme=does-not-exist');

        $response->assertOk();
        $response->assertSee('data-theme="night-wires"', false);
        $response->assertCookieMissing('site_theme');
    }

    public function test_theme_switcher_lists_every_theme_when_there_is_more_than_one(): void
    {
        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee(route('canvas', ['theme' => 'paper']), false);
        $response->assertSeeText(['Night Wires', 'Paper']);
    }
}
