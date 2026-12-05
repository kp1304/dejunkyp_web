<?php

namespace Tests\Feature\Http\Controllers;

use Illuminate\Support\Facades\File;
use Tests\TestCase;

class LinkPlacementControllerTest extends TestCase
{
    private string $content;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();

        // A scratch copy of the fixture content, so saving pins never touches the fixtures.
        $this->content = storage_path('framework/testing/placement-content');
        File::deleteDirectory($this->content);
        File::copyDirectory(base_path('tests/Fixtures/content/links'), $this->content.'/links');
        config(['content.path' => $this->content]);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->content);

        parent::tearDown();
    }

    /**
     * Turn editing on, outside the testing environment so (as for real) saving needs the CSRF token.
     */
    private function enableEditing(): void
    {
        config(['content.editing' => true]);
        $this->app['env'] = 'local';
        $this->withSession(['_token' => 'test-token'])->withHeader('X-CSRF-TOKEN', 'test-token');
    }

    public function test_edit_page_is_not_found_while_editing_is_off_even_with_app_env_local(): void
    {
        $this->app['env'] = 'local';

        $response = $this->get(route('links.placement.edit'));

        $response->assertNotFound();
    }

    public function test_saving_is_not_found_while_editing_is_off(): void
    {
        $this->app['env'] = 'local';
        $this->withSession(['_token' => 'test-token'])->withHeader('X-CSRF-TOKEN', 'test-token');

        $response = $this->putJson(route('links.placement.update'), ['treasures' => ['tools' => ['x' => 1, 'y' => 2]], 'stops' => []]);

        $response->assertNotFound();
        $this->assertFileDoesNotExist($this->content.'/links/_placement.json');
    }

    public function test_edit_page_shows_the_canvas_in_edit_mode_while_editing_is_on(): void
    {
        $this->enableEditing();

        $response = $this->get(route('links.placement.edit'));

        $response->assertOk();
        $response->assertSee('data-editing', false);
        $response->assertSee('data-placer', false);
    }

    public function test_saving_writes_the_pins_and_the_canvas_uses_them(): void
    {
        $this->enableEditing();

        $response = $this->putJson(route('links.placement.update'), [
            'treasures' => ['tools' => ['x' => 1200.4, 'y' => -300]],
            'stops' => ['beta' => ['x' => 50, 'y' => 60]],
        ]);

        $response->assertOk();
        $response->assertExactJson([
            'treasures' => ['tools' => ['x' => 1200, 'y' => -300]],
            'stops' => ['beta' => ['x' => 50, 'y' => 60]],
        ]);

        $page = $this->get(route('canvas'));

        $page->assertOk();
        $page->assertSee('data-pin-x="1200" data-pin-y="-300"', false);
        $page->assertSee('data-pin-x="50" data-pin-y="60"', false);
    }

    public function test_saving_with_no_pins_unpins_everything(): void
    {
        $this->enableEditing();
        File::put($this->content.'/links/_placement.json', '{"treasures":{"tools":{"x":1,"y":2}},"stops":{}}');

        $response = $this->putJson(route('links.placement.update'), ['treasures' => [], 'stops' => []]);

        $response->assertOk();
        $response->assertExactJson(['treasures' => [], 'stops' => []]);
        $this->get(route('canvas'))->assertDontSee('data-pin-x', false);
    }

    public function test_rejects_saving_without_the_csrf_token(): void
    {
        config(['content.editing' => true]);
        $this->app['env'] = 'local';

        $response = $this->putJson(route('links.placement.update'), ['treasures' => [], 'stops' => []]);

        $response->assertStatus(419);
        $this->assertFileDoesNotExist($this->content.'/links/_placement.json');
    }

    public function test_rejects_a_pin_for_a_link_that_does_not_exist(): void
    {
        $this->enableEditing();

        $response = $this->putJson(route('links.placement.update'), ['treasures' => [], 'stops' => ['nope' => ['x' => 1, 'y' => 2]]]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['stops.nope' => 'There is no link called nope.']);
        $this->assertFileDoesNotExist($this->content.'/links/_placement.json');
    }

    public function test_rejects_a_pin_without_numeric_coordinates(): void
    {
        $this->enableEditing();

        $response = $this->putJson(route('links.placement.update'), ['treasures' => ['tools' => ['x' => 'left', 'y' => 2]], 'stops' => []]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors('treasures.tools.x');
        $this->assertFileDoesNotExist($this->content.'/links/_placement.json');
    }
}
