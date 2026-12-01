<?php

namespace Tests\Feature\Http\Controllers;

use Tests\TestCase;

class MusicSongMapTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();

        config(['content.path' => base_path('tests/Fixtures/content')]);
    }

    public function test_music_shows_every_song_as_a_dot_styled_by_its_words(): void
    {
        $response = $this->get('/music');

        $response->assertOk();
        $response->assertSee('class="nm-song nm-song--intense nm-song--bright nm-song--complex"', false);
        $response->assertSee('class="nm-song nm-song--calm nm-song--dark nm-song--simple"', false);
        $response->assertSee('href="'.route('vault', ['area' => 'music', 'note' => 'first-song']).'"', false);
        $response->assertDontSee('role="dialog"', false);
    }

    public function test_songs_sit_by_lyric_or_vibe_and_voice_or_instrument(): void
    {
        $response = $this->get('/music');

        $response->assertOk();
        $response->assertSee('style="left: 28%; top: 28%"', false);
        $response->assertSee('style="left: 72%; top: 72%"', false);
    }

    public function test_opening_a_song_shows_its_window_with_title_latin_and_artist(): void
    {
        $response = $this->get('/music/first-song');

        $response->assertOk();
        $response->assertSee('role="dialog"', false);
        $response->assertSeeInOrder(['song.window', '最初の歌', 'Saisho no Uta', 'artist', 'フィクスチャ', 'Fixture Band'], false);
        $response->assertSee('<span class="nm-trait is-on">lyric</span>', false);
        $response->assertSee('<span class="nm-trait">vibe</span>', false);
        $response->assertSeeText('Fixture note about the first song.');
        $response->assertSee('href="'.route('vault', ['area' => 'music']).'#song-first-song" aria-label="Close song window"', false);
    }

    public function test_youtube_link_gets_a_player_that_loads_nothing_until_play(): void
    {
        $response = $this->get('/music/first-song');

        $response->assertOk();
        $response->assertSee('data-youtube="abcdefghijk"', false);
        $response->assertDontSee('<iframe', false);
    }

    public function test_other_links_open_out_without_a_player(): void
    {
        $response = $this->get('/music/second-song');

        $response->assertOk();
        $response->assertSee('href="https://example.com/second"', false);
        $response->assertDontSee('data-youtube=', false);
    }

    public function test_window_lists_close_songs_by_latin_title(): void
    {
        $response = $this->get('/music/second-song');

        $response->assertOk();
        $response->assertSeeInOrder(['Sounds close to this', 'Saisho no Uta', 'Fixture Band']);
    }

    public function test_filter_dims_songs_that_do_not_match_and_stays_on_links(): void
    {
        $response = $this->get('/music?mood=dark');

        $response->assertOk();
        $response->assertSee('nm-song--complex is-dim', false);
        $response->assertSee('class="nm-song nm-song--calm nm-song--dark nm-song--simple"', false);
        $response->assertSee('href="'.route('vault', ['area' => 'music', 'note' => 'first-song', 'mood' => 'dark']).'"', false);
        $response->assertSeeInOrder(['class="nm-chip is-on"', 'aria-current="true"', 'dark</a>'], false);
    }

    public function test_unknown_filter_values_are_ignored(): void
    {
        $response = $this->get('/music?mood=sparkly&energy=intense');

        $response->assertOk();
        $response->assertDontSee('sparkly');
        $response->assertSee('nm-song--calm nm-song--dark nm-song--simple is-dim', false);
    }

    public function test_filters_that_match_nothing_offer_to_clear_them(): void
    {
        $response = $this->get('/music?mood=dark&energy=intense');

        $response->assertOk();
        $response->assertSeeText('No song matches all of these.');
        $response->assertSee('<a href="'.route('vault', ['area' => 'music']).'">Clear filters</a>', false);
    }

    public function test_title_with_multibyte_characters_stays_whole(): void
    {
        $response = $this->get('/music/third-song');

        $response->assertOk();
        $response->assertSeeInOrder(['class="nm-window__title"', 'lang="ja"', '>しゅくだい</h2>'], false);
        $response->assertDontSee("data-site-map=''", false);
    }

    public function test_artist_shows_when_only_a_latin_name_is_given(): void
    {
        $response = $this->get('/music/third-song');

        $response->assertOk();
        $response->assertSee('<p class="nm-window__artist"><span>artist</span> Latin Only Artist</p>', false);
    }

    public function test_page_behind_an_open_song_window_is_inert(): void
    {
        $this->get('/music/first-song')->assertSee('<div class="nm-backstage"  inert >', false);
        $this->get('/music')->assertDontSee(' inert ', false);
    }

    public function test_files_starting_with_an_underscore_are_not_songs(): void
    {
        $this->get('/music')->assertDontSee('Hidden Draft');
        $this->get('/music/_draft')->assertNotFound();
    }
}
