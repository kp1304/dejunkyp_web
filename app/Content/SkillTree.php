<?php

namespace App\Content;

use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Turns Blog notes into an RPG character: every post earns EXP from its
 * reading time, its tags are the skills it trains, and the posts grow a
 * skill tree out from the middle. Nothing is scored by hand.
 *
 * A post lists its skills as tags; the first two count. A post with two
 * skills sits between both branches, links to both and splits its EXP.
 */
class SkillTree
{
    public const EXP_PER_MINUTE = 10;

    public const EXP_PER_LEVEL = 100;

    public const EXP_PER_SKILL_LEVEL = 50;

    public const WORDS_PER_MINUTE = 200;

    /**
     * Tree spacing in pixels at full size: skill diamonds sit FIRST from the
     * middle and every post one STEP further out than the last on its branch.
     */
    private const FIRST = 170;

    private const STEP = 190;

    public function __construct(private Vault $vault) {}

    /**
     * @return array{
     *     posts: Collection<string, BlogPost>,
     *     skills: list<array{key: string, name: string, index: int, exp: int, level: int, percent: int, x: float, y: float, labelAbove: bool, dim: bool}>,
     *     links: list<array{x: float, y: float, length: float, angle: float, skill: ?string, dim: bool}>,
     *     locks: list<array{x: float, y: float, dim: bool}>,
     *     history: list<array{type: string, post?: BlogPost, from?: int, to?: int, date?: string, skills?: list<string>}>,
     *     total: int,
     *     level: int,
     *     inLevel: int,
     *     extent: int,
     *     filter: ?string,
     *     skillNames: array<string, string>,
     * }
     */
    public function build(string $area, ?string $filter = null): array
    {
        $notes = $this->vault->notes($area)
            ->reject(fn (Note $note) => $note->isIndex())
            ->sortBy([fn (Note $a, Note $b) => [$this->date($a)?->getTimestamp() ?? 0, $a->slug] <=> [$this->date($b)?->getTimestamp() ?? 0, $b->slug]]);

        $skillKeys = $notes->flatMap(fn (Note $note) => $this->skillsOf($note))->unique()->values()->all();
        $filter = in_array($filter, $skillKeys, true) ? $filter : null;
        $angles = collect($skillKeys)->mapWithKeys(fn (string $key, int $i) => [$key => -90 + $i * 360 / max(count($skillKeys), 1)])->all();

        $links = [];
        $depth = [];
        $tip = [];
        $skillExp = [];

        foreach ($skillKeys as $key) {
            $depth[$key] = 0;
            $tip[$key] = $this->point($angles[$key], self::FIRST);
            $skillExp[$key] = 0;
            $links[] = $this->link($this->point($angles[$key], 56), $tip[$key], $key, $filter !== null && $filter !== $key);
        }

        $total = 0;
        $posts = collect();
        $history = [];
        $levelSkills = [];

        foreach ($notes as $note) {
            $skills = $this->skillsOf($note);
            $minutes = $this->minutes($note);
            $exp = $minutes * self::EXP_PER_MINUTE;
            $before = $this->levelFor($total);
            $total += $exp;
            $after = $this->levelFor($total);
            $share = intdiv($exp, count($skills));

            $gains = [];

            foreach ($skills as $key) {
                $skillExp[$key] = ($skillExp[$key] ?? 0) + $share;
                $gains[] = ['skill' => $key, 'exp' => $share, 'level' => intdiv($skillExp[$key], self::EXP_PER_SKILL_LEVEL) + 1];
                $levelSkills[$key] = true;
            }

            $step = max(array_map(fn (string $key) => $depth[$key] ?? 0, $skills)) + 1;
            $angle = count($skills) > 1 ? $this->between($angles[$skills[0]] ?? -90, $angles[$skills[1]] ?? -90) : ($angles[$skills[0]] ?? -90);
            $spot = $this->point($angle, self::FIRST + self::STEP * $step);
            $matches = $filter === null || in_array($filter, $skills, true);

            foreach ($skills as $key) {
                $links[] = $this->link($tip[$key] ?? [0, 0], $spot, $key, $filter !== null && $filter !== $key);
                $tip[$key] = $spot;
                $depth[$key] = $step;
            }

            $post = new BlogPost(
                slug: $note->slug,
                title: $note->title,
                date: $this->date($note),
                minutes: $minutes,
                exp: $exp,
                skills: $skills,
                excerpt: $this->excerpt($note),
                objectives: collect($note->headings)->where('level', 2)->map(fn (array $heading) => ['text' => $heading['text'], 'id' => $heading['id']])->values()->all(),
                gains: $gains,
                totalAfter: $total,
                levelAfter: $after,
                leveledUp: $after > $before,
                x: round($spot[0], 1),
                y: round($spot[1], 1),
                labelAbove: $angle < -60 && $angle > -120,
                matchesFilter: $matches,
            );

            $posts->put($note->slug, $post);

            if ($matches) {
                $history[] = ['type' => 'post', 'post' => $post];
            }

            if ($after > $before) {
                $history[] = ['type' => 'level', 'from' => $before, 'to' => $after, 'date' => $post->shortDate(), 'skills' => array_keys($levelSkills)];
                $levelSkills = [];
            }
        }

        $locks = [];
        $skills = [];

        foreach ($skillKeys as $i => $key) {
            $dim = $filter !== null && $filter !== $key;
            $next = $this->point($angles[$key], self::FIRST + self::STEP * ($depth[$key] + 1));
            $links[] = $this->link($tip[$key], $next, null, $dim);
            $locks[] = ['x' => round($next[0], 1), 'y' => round($next[1], 1), 'dim' => $dim];

            $spot = $this->point($angles[$key], self::FIRST);
            $skills[] = [
                'key' => $key,
                'name' => $this->skillName($key),
                'index' => $i,
                'exp' => $skillExp[$key],
                'level' => intdiv($skillExp[$key], self::EXP_PER_SKILL_LEVEL) + 1,
                'percent' => intdiv(($skillExp[$key] % self::EXP_PER_SKILL_LEVEL) * 100, self::EXP_PER_SKILL_LEVEL),
                'x' => round($spot[0], 1),
                'y' => round($spot[1], 1),
                'labelAbove' => $angles[$key] < -60 && $angles[$key] > -120,
                'dim' => $dim,
            ];
        }

        $extent = (int) ceil(collect($locks)->merge($posts->map(fn (BlogPost $post) => ['x' => $post->x, 'y' => $post->y]))
            ->flatMap(fn (array $spot) => [abs($spot['x']), abs($spot['y'])])
            ->push(self::FIRST)
            ->max());

        return [
            'posts' => $posts,
            'skills' => $skills,
            'links' => $links,
            'locks' => $locks,
            'history' => array_reverse($history),
            'total' => $total,
            'level' => $this->levelFor($total),
            'inLevel' => $total % self::EXP_PER_LEVEL,
            'extent' => $extent + 100,
            'filter' => $filter,
            'skillNames' => collect($skillKeys)->mapWithKeys(fn (string $key) => [$key => $this->skillName($key)])->all(),
        ];
    }

    public function skillName(string $key): string
    {
        return Str::of($key)->replace('-', ' ')->ucfirst()->toString();
    }

    private function levelFor(int $total): int
    {
        return intdiv($total, self::EXP_PER_LEVEL) + 1;
    }

    /**
     * Skill keys from the note's tags: lowercase, dashes for spaces, the first two.
     * A post without tags trains "misc".
     *
     * @return list<string>
     */
    private function skillsOf(Note $note): array
    {
        return collect($note->tags)
            ->map(fn (string $tag) => Str::slug($tag))
            ->filter()
            ->unique()
            ->take(2)
            ->values()
            ->whenEmpty(fn (Collection $none) => $none->push('misc'))
            ->all();
    }

    private function date(Note $note): ?CarbonImmutable
    {
        $value = $note->properties['date'] ?? null;

        if ($value === null || ! preg_match('/\A\d{4}-\d{2}-\d{2}\z/', $value)) {
            return null;
        }

        return CarbonImmutable::createFromFormat('!Y-m-d', $value) ?: null;
    }

    /**
     * Reading time in whole minutes, at least one.
     */
    private function minutes(Note $note): int
    {
        $words = str_word_count(strip_tags($note->bodyHtml));

        return max(1, (int) ceil($words / self::WORDS_PER_MINUTE));
    }

    /**
     * The first paragraph as plain text, for lists and cards.
     */
    private function excerpt(Note $note): string
    {
        if (! preg_match('#<p>(.*?)</p>#s', $note->bodyHtml, $match)) {
            return '';
        }

        return Str::limit(html_entity_decode(strip_tags($match[1]), ENT_QUOTES | ENT_HTML5), 220);
    }

    /**
     * @return array{0: float, 1: float}
     */
    private function point(float $angle, float $radius): array
    {
        $rad = deg2rad($angle);

        return [cos($rad) * $radius, sin($rad) * $radius];
    }

    /**
     * The angle halfway between two others, the short way round.
     */
    private function between(float $a, float $b): float
    {
        $difference = fmod($b - $a + 540, 360) - 180;

        return $a + $difference / 2;
    }

    /**
     * @param  array{0: float, 1: float}  $from
     * @param  array{0: float, 1: float}  $to
     * @return array{x: float, y: float, length: float, angle: float, skill: ?string, dim: bool}
     */
    private function link(array $from, array $to, ?string $skill, bool $dim): array
    {
        $dx = $to[0] - $from[0];
        $dy = $to[1] - $from[1];

        return [
            'x' => round($from[0], 1),
            'y' => round($from[1], 1),
            'length' => round(sqrt($dx * $dx + $dy * $dy), 1),
            'angle' => round(rad2deg(atan2($dy, $dx)), 2),
            'skill' => $skill,
            'dim' => $dim,
        ];
    }
}
