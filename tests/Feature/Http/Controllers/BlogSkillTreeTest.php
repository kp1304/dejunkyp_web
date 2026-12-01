<?php

namespace Tests\Feature\Http\Controllers;

use App\Content\SkillTree;
use Tests\TestCase;

class BlogSkillTreeTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();

        config(['content.path' => base_path('tests/Fixtures/content')]);
    }

    public function test_reading_time_becomes_exp_and_levels(): void
    {
        $tree = app(SkillTree::class)->build('blog');

        $this->assertSame(['alpha', 'beta', 'gamma'], $tree['posts']->keys()->all());
        $this->assertSame([50, 50, 10], $tree['posts']->pluck('exp')->all());
        $this->assertSame(110, $tree['total']);
        $this->assertSame(2, $tree['level']);
        $this->assertSame(10, $tree['inLevel']);
    }

    public function test_a_post_with_two_skills_splits_its_exp_and_sits_between_both_branches(): void
    {
        $tree = app(SkillTree::class)->build('blog');
        $beta = $tree['posts']['beta'];
        $skills = collect($tree['skills'])->keyBy('key');

        $this->assertSame(['build', 'homelab'], $beta->skills);
        $this->assertSame([25, 25], array_column($beta->gains, 'exp'));
        $this->assertSame(2, $skills['homelab']['level']);
        $this->assertSame(1, $skills['build']['level']);

        $angle = rad2deg(atan2($beta->y, $beta->x));
        $this->assertEqualsWithDelta(-30.0, $angle, 0.5);
    }

    public function test_a_post_without_tags_trains_misc(): void
    {
        $this->assertSame(['misc'], app(SkillTree::class)->build('blog')['posts']['gamma']->skills);
    }

    public function test_blog_shows_the_character_and_a_level_up_in_the_history(): void
    {
        $response = $this->get('/blog');

        $response->assertOk();
        $response->assertSee('<span class="nb-lv">Lv 2</span>', false);
        $response->assertSeeTextInOrder(['Gamma Post', 'LEVEL UP', 'Lv 1 → Lv 2', 'Beta Post', 'Alpha Post']);
        $response->assertDontSee('role="dialog"', false);
        $response->assertDontSee('Hidden Draft');
    }

    public function test_filtering_by_a_skill_keeps_only_its_posts_in_the_history(): void
    {
        $response = $this->get('/blog?skill=build');

        $response->assertOk();
        $response->assertSeeText('Build only');
        $response->assertSee('class="nb-row" style="--a: var(--nb-skill-1); --b: var(--nb-skill-0);"', false);
        $this->assertSame(1, substr_count($response->getContent(), 'class="nb-row"'));
    }

    public function test_an_unknown_skill_filter_is_ignored(): void
    {
        $this->get('/blog?skill=nope')->assertOk()->assertSeeText('all skills');
    }

    public function test_opening_a_post_shows_its_reward_and_objectives(): void
    {
        $response = $this->get('/blog/beta');

        $response->assertOk();
        $response->assertSee('<div class="nb-backstage"  inert >', false);
        $response->assertSeeTextInOrder(['post.detail', 'Beta Post', '1 Feb 2026', '5 min read']);
        $response->assertSeeTextInOrder(['LEVEL UP: hit Lv 2', '+50 EXP', 'Build +25', 'Homelab +25']);
        $response->assertSee('<a href="#plan-the-box"><span aria-hidden="true">[x]</span> Plan the box</a>', false);
        $response->assertSee('href="'.route('vault', ['area' => 'blog', 'note' => 'gamma']).'">◀ newer post</a>', false);
        $response->assertSee('href="'.route('vault', ['area' => 'blog', 'note' => 'alpha']).'">older post ▶</a>', false);
    }

    public function test_drafts_starting_with_an_underscore_are_not_posts(): void
    {
        $this->get('/blog/_draft')->assertNotFound();
    }
}
