{{-- The Blog skill tree, centred on KP. "mini" is a small picture made of dots; "world" has a link per post and per skill. --}}
@props(['tree', 'mode' => 'world', 'postUrl' => null, 'skillUrl' => null])

@php
    $palette = fn (int $index) => 'var(--nb-skill-'.($index % 6).')';
    $colours = collect($tree['skills'])->mapWithKeys(fn (array $skill) => [$skill['key'] => $palette($skill['index'])]);
    $spot = fn (float $x, float $y) => "--x: {$x}; --y: {$y};";
    $split = fn (\App\Content\BlogPost $post) => '--a: '.$colours[$post->skills[0]].'; --b: '.$colours[$post->skills[array_key_last($post->skills)]].';';
@endphp

<div {{ $attributes->class(['nb-tree', 'nb-tree--'.$mode]) }} style="--extent: {{ $tree['extent'] }}">
    @foreach ($tree['links'] as $link)
        <span @class(['nb-link', 'is-dim' => $link['dim'], 'is-next' => $link['skill'] === null]) style="{{ $spot($link['x'], $link['y']) }} --length: {{ $link['length'] }}; --angle: {{ $link['angle'] }}deg; @if ($link['skill']) --c: {{ $colours[$link['skill']] }}; @endif" aria-hidden="true"></span>
    @endforeach

    @foreach ($tree['locks'] as $lock)
        <span @class(['nb-lock', 'is-dim' => $lock['dim']]) style="{{ $spot($lock['x'], $lock['y']) }}" aria-hidden="true"><span>next post</span></span>
    @endforeach

    <span class="nb-core" aria-hidden="true"><b>KP</b><small>Lv {{ $tree['level'] }}</small></span>

    @foreach ($tree['skills'] as $skill)
        @if ($mode === 'mini')
            <span @class(['nb-skill', 'is-dim' => $skill['dim']]) style="{{ $spot($skill['x'], $skill['y']) }} --c: {{ $palette($skill['index']) }}" aria-hidden="true"></span>
        @else
            <a href="{{ $skillUrl($skill['key']) }}" @class(['nb-skill', 'is-dim' => $skill['dim'], 'is-on' => $tree['filter'] === $skill['key'], 'is-label-above' => $skill['labelAbove']]) style="{{ $spot($skill['x'], $skill['y']) }} --c: {{ $palette($skill['index']) }}"
                aria-label="{{ $skill['name'] }} skill, level {{ $skill['level'] }}{{ $tree['filter'] === $skill['key'] ? ', showing only this skill' : '' }}"><span class="nb-skill__lv">Lv {{ $skill['level'] }}</span><span class="nb-skill__name">{{ $skill['name'] }}</span></a>
        @endif
    @endforeach

    @foreach ($tree['posts'] as $post)
        @if ($mode === 'mini')
            <span @class(['nb-node', 'is-dim' => ! $post->matchesFilter]) style="{{ $spot($post->x, $post->y) }} {{ $split($post) }}" aria-hidden="true"></span>
        @else
            <a id="node-{{ $post->slug }}" href="{{ $postUrl($post->slug) }}" @class(['nb-node', 'is-dim' => ! $post->matchesFilter, 'is-label-above' => $post->labelAbove]) style="{{ $spot($post->x, $post->y) }} {{ $split($post) }}">
                <span class="nb-node__stripe" aria-hidden="true"></span>
                <strong class="nb-node__title">{{ $post->title }}</strong>
                <span class="nb-node__skill">{{ collect($post->skills)->map(fn (string $key) => $tree['skillNames'][$key])->join(' + ') }}</span>
                <span class="nb-node__meta"><span>{{ $post->shortDate() }}</span><span class="nb-exp">+{{ $post->exp }} EXP</span></span>
                @if ($post->leveledUp)
                    <span class="nb-node__badge">Lv {{ $post->levelAfter }}!</span>
                @endif
            </a>
        @endif
    @endforeach
</div>
