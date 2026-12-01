{{-- Blog as an RPG character: EXP bar, skill tree and level history. Below 1024px the skill tree becomes the page and you slide around it. --}}
@php
    $index = $notes->get($area);
    $filterQuery = $tree['filter'] ? ['skill' => $tree['filter']] : [];
    $postUrl = fn (string $slug) => route('vault', ['area' => $area, 'note' => $slug] + $filterQuery);
    $skillUrl = fn (?string $key) => route('vault', ['area' => $area] + ($key !== null && $key !== $tree['filter'] ? ['skill' => $key] : []));
    $closeUrl = route('vault', ['area' => $area] + $filterQuery).($post ? '#node-'.$post->slug : '');
    $palette = fn (int $index) => 'var(--nb-skill-'.($index % 6).')';
    $colours = collect($tree['skills'])->mapWithKeys(fn (array $skill) => [$skill['key'] => $palette($skill['index'])]);
    $split = fn (\App\Content\BlogPost $item) => '--a: '.$colours[$item->skills[0]].'; --b: '.$colours[$item->skills[array_key_last($item->skills)]].';';
    $skillNames = fn (\App\Content\BlogPost $item) => collect($item->skills)->map(fn (string $key) => $tree['skillNames'][$key])->join(' + ');
    $latest = $tree['posts']->last();
    $nextLevel = $tree['level'] + 1;
    $toNext = \App\Content\SkillTree::EXP_PER_LEVEL - $tree['inLevel'];

    // Where the slide view starts: the middle, or the filtered skill's branch.
    $focus = ['x' => 0, 'y' => 0];
    if ($tree['filter']) {
        $spots = $tree['posts']->filter(fn ($item) => $item->matchesFilter)->map(fn ($item) => ['x' => $item->x, 'y' => $item->y])
            ->push(collect($tree['skills'])->firstWhere('key', $tree['filter']));
        $focus = ['x' => round($spots->avg('x')), 'y' => round($spots->avg('y'))];
    }

    if ($post) {
        $slugs = $tree['posts']->keys();
        $at = $slugs->search($post->slug);
        $older = $at > 0 ? $tree['posts'][$slugs[$at - 1]] : null;
        $newer = $at < $slugs->count() - 1 ? $tree['posts'][$slugs[$at + 1]] : null;
    }
@endphp

<x-layouts.site :title="($post ? $post->title.' - ' : '').($index?->title ?? 'Blog').' - dejunkyp'" class="nv-page">
    <x-themes.night-wires.canvas-world :nodes="$canvasNodes" :servers="$servers" :settings="$settings" :current="$area" />
    <x-themes.night-wires.canvas-chrome :nodes="$canvasNodes" :settings="$settings" :current="$area" />

    <div data-area-window="{{ $area }}" class="nv-app nb-app" style="view-transition-name: area-{{ $area }}">
        {{-- While a post.detail window is open, everything behind it is inert. --}}
        <div class="nb-backstage" @if ($post) inert @endif>
        <x-themes.night-wires.vault-top :area="$area" :areas="$areas" :servers="$servers" />

        <main class="nb-main">
            <h1 class="sr-only">{{ $index?->title ?? 'Blog' }}</h1>

            <section class="nb-char nb-win" aria-label="Character">
                <span class="nb-avatar" aria-hidden="true">KP</span>
                <div class="nb-char__info">
                    <p class="nb-char__name"><strong>dejunkyp</strong> <span>class: gamer / server keeper</span></p>
                    <div class="nb-char__exp">
                        <span class="nb-lv">Lv {{ $tree['level'] }}</span>
                        <span class="nb-bar nb-bar--big" role="img" aria-label="{{ $tree['inLevel'] }} of {{ \App\Content\SkillTree::EXP_PER_LEVEL }} EXP to level {{ $nextLevel }}"><i style="width: {{ $tree['inLevel'] }}%"></i></span>
                        <span class="nb-char__next">EXP {{ $tree['inLevel'] }} / {{ \App\Content\SkillTree::EXP_PER_LEVEL }} · {{ $toNext }} to Lv {{ $nextLevel }}</span>
                    </div>
                </div>
                <dl class="nb-stats">
                    <div><dt>posts</dt><dd>{{ $tree['posts']->count() }}</dd></div>
                    <div><dt>total EXP</dt><dd>{{ $tree['total'] }}</dd></div>
                    <div><dt>last post</dt><dd>{{ $latest?->shortDate() ?? 'none' }}</dd></div>
                </dl>
                <a class="nb-history-open" href="#level-history">history</a>
            </section>

            <aside class="nb-skills nb-win" aria-label="Skills">
                <div class="nb-skills__head">
                    <h2>Skill tree</h2>
                    <a class="nb-ghost" href="#skill-tree">open ⤢</a>
                </div>
                <a class="nb-mini" href="#skill-tree" aria-label="Open the full skill tree">
                    <x-themes.night-wires.skill-tree :tree="$tree" mode="mini" />
                </a>
                <p class="nb-label">skills · pick one to filter the history</p>
                <nav class="nb-skilllist" aria-label="Filter by skill">
                    <a href="{{ $skillUrl(null) }}" @class(['nb-skillrow', 'is-on' => ! $tree['filter']]) @if (! $tree['filter']) aria-current="true" @endif style="--c: var(--color-dj-text)">
                        <i aria-hidden="true"></i><span>All skills</span><small>Lv {{ $tree['level'] }}</small><span class="nb-bar"><i style="width: {{ $tree['inLevel'] }}%"></i></span>
                    </a>
                    @foreach ($tree['skills'] as $skill)
                        @php($isOn = $tree['filter'] === $skill['key'])
                        <a href="{{ $skillUrl($skill['key']) }}" @class(['nb-skillrow', 'is-on' => $isOn]) @if ($isOn) aria-current="true" @endif style="--c: {{ $palette($skill['index']) }}">
                            <i aria-hidden="true"></i><span>{{ $skill['name'] }}</span><small>Lv {{ $skill['level'] }}</small><span class="nb-bar"><i style="width: {{ $skill['percent'] }}%"></i></span>
                        </a>
                    @endforeach
                </nav>
            </aside>

            <section id="level-history" class="nb-history nb-win" aria-labelledby="history-title">
                <header class="nb-history__head">
                    <h2 id="history-title">Level history</h2>
                    <span class="nb-label">{{ $tree['filter'] ? $tree['skillNames'][$tree['filter']].' only' : 'all skills' }} · newest first</span>
                    <a class="nb-sheet-close" href="#" aria-label="Close level history"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg></a>
                </header>
                <div class="nb-timeline">
                    <p class="nb-up nb-up--next"><span class="nb-up__icon" aria-hidden="true"></span><b>next: Lv {{ $nextLevel }}</b> <span class="nb-label">{{ $toNext }} EXP to go</span></p>
                    @forelse ($tree['history'] as $item)
                        @if ($item['type'] === 'level')
                            <p class="nb-up"><span class="nb-up__icon nb-up__icon--star" aria-hidden="true"></span><b class="nb-up__word">LEVEL UP</b> <b>Lv {{ $item['from'] }} → Lv {{ $item['to'] }}</b> <span class="nb-label">{{ $item['date'] }} · earned with {{ collect($item['skills'])->map(fn ($key) => $tree['skillNames'][$key])->join(', ') }}</span></p>
                        @else
                            @php($item = $item['post'])
                            <a href="{{ $postUrl($item->slug) }}" @class(['nb-row', 'is-current' => $post?->slug === $item->slug]) style="{{ $split($item) }}">
                                <i class="nb-row__dot" aria-hidden="true"></i>
                                <span class="nb-row__main"><strong>{{ $item->title }}</strong><span><span class="nb-row__skill">{{ $skillNames($item) }}</span> · {{ $item->shortDate() }}</span></span>
                                <span class="nb-exp">+{{ $item->exp }}</span>
                            </a>
                        @endif
                    @empty
                        <p class="nb-empty">No posts yet. Add a note to resources/content/{{ $area }}/ to start levelling up.</p>
                    @endforelse
                    <p class="nb-start">Lv 1 · started the blog</p>
                </div>
            </section>

            <section id="skill-tree" class="nb-treewin" aria-labelledby="tree-title">
                <header class="nb-treewin__bar">
                    <span class="nv-gwin__lights" aria-hidden="true"><i></i><i></i><i></i></span>
                    <h2 id="tree-title">skill.tree</h2>
                    <a class="nb-treewin__close" href="#" aria-label="Close skill tree"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg></a>
                </header>
                <div class="nb-view" data-skill-view data-focus-x="{{ $focus['x'] }}" data-focus-y="{{ $focus['y'] }}">
                    <div class="nb-world" data-skill-world>
                        <x-themes.night-wires.skill-tree :tree="$tree" mode="world" :post-url="$postUrl" :skill-url="$skillUrl" />
                    </div>
                    <p class="nb-view__hint">drag to look around · tap a card</p>
                    <button type="button" class="nb-recenter" data-skill-recenter aria-label="Back to the middle" hidden>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>
                    </button>
                </div>
            </section>

            <nav class="nb-jump" aria-label="Jump to a skill">
                <a href="{{ $skillUrl(null) }}" @class(['nb-chip', 'is-on' => ! $tree['filter']]) style="--c: var(--color-dj-text)"><i aria-hidden="true"></i>Everything <small>Lv {{ $tree['level'] }}</small></a>
                @foreach ($tree['skills'] as $skill)
                    <a href="{{ $skillUrl($skill['key']) }}" @class(['nb-chip', 'is-on' => $tree['filter'] === $skill['key']]) style="--c: {{ $palette($skill['index']) }}"><i aria-hidden="true"></i>{{ $skill['name'] }} <small>Lv {{ $skill['level'] }}</small></a>
                @endforeach
            </nav>
        </main>

        <x-themes.night-wires.graph-window :graph="$graph" :current="$graphCurrent" :layout="$graphLayout" />
        </div>

        @if ($post)
            <a class="nm-backdrop" href="{{ $closeUrl }}" tabindex="-1" aria-hidden="true"></a>
            <section class="nb-window" role="dialog" aria-modal="true" aria-labelledby="post-title" data-post-window>
                <header class="nm-window__bar">
                    <span class="nv-gwin__lights" aria-hidden="true"><i></i><i></i><i></i></span>
                    <p class="nm-window__name">post.detail</p>
                    <a class="nm-window__close" href="{{ $closeUrl }}" aria-label="Close post details" data-post-close>
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg>
                    </a>
                </header>

                <div class="nb-window__body">
                    <article class="nb-window__post">
                        <p class="nb-tags">
                            @foreach ($post->skills as $key)
                                <span style="--c: {{ $colours[$key] }}">{{ $tree['skillNames'][$key] }}</span>
                            @endforeach
                            @if ($post->isMixed())
                                <span class="nb-label">mixed skills: this post sits between both branches</span>
                            @endif
                        </p>
                        <h2 id="post-title" class="nb-window__title">{{ $post->title }}</h2>
                        <p class="nb-label nb-window__meta">{{ $post->longDate() }} · {{ $post->minutes }} min read</p>
                        <div class="nv-markdown nb-window__text">
                            {!! $note->bodyHtml !!}
                        </div>
                    </article>

                    <aside class="nb-reward" aria-label="Reward">
                        @if ($post->leveledUp)
                            <p class="nb-reward__up"><span class="nb-up__icon nb-up__icon--star" aria-hidden="true"></span>LEVEL UP: hit Lv {{ $post->levelAfter }}</p>
                        @endif
                        <p class="nb-label">reward</p>
                        <p class="nb-reward__exp">+{{ $post->exp }} EXP</p>
                        @foreach ($post->gains as $gain)
                            <p class="nb-reward__gain" style="--c: {{ $colours[$gain['skill']] }}"><span>◆ {{ $tree['skillNames'][$gain['skill']] }} +{{ $gain['exp'] }}</span><span>→ Lv {{ $gain['level'] }}</span></p>
                        @endforeach
                        <p class="nb-label">dejunkyp after this post</p>
                        <p class="nb-reward__level"><span>Lv {{ $post->levelAfter }}</span><span class="nb-bar nb-bar--big"><i style="width: {{ $post->totalAfter % \App\Content\SkillTree::EXP_PER_LEVEL }}%"></i></span></p>
                        <p class="nb-label">{{ $post->totalAfter }} EXP total</p>
                        @if ($post->objectives)
                            <p class="nb-label">objectives</p>
                            <ul class="nb-objectives">
                                @foreach ($post->objectives as $objective)
                                    <li><a href="#{{ $objective['id'] }}"><span aria-hidden="true">[x]</span> {{ $objective['text'] }}</a></li>
                                @endforeach
                            </ul>
                        @endif
                    </aside>
                </div>

                <footer class="nb-window__foot">
                    @if ($newer)
                        <a class="nb-ghost" href="{{ $postUrl($newer->slug) }}">◀ newer post</a>
                    @endif
                    @if ($older)
                        <a class="nb-ghost" href="{{ $postUrl($older->slug) }}">older post ▶</a>
                    @endif
                </footer>
            </section>
        @endif
    </div>
</x-layouts.site>
