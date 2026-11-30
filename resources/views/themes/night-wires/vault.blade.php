<x-layouts.site :title="$note->title.' - dejunkyp'" class="nv-page">
    <div class="nv-app">
        <header class="nv-top">
            <span class="nv-dots" aria-hidden="true"><i></i><i></i><i></i></span>
            <a class="nv-home" href="{{ route('canvas') }}">Back to PC</a>
            <nav class="nv-tabs" aria-label="Site areas">
                @foreach ($areas as $slug => $item)
                    <a href="{{ $item['url'] }}" @class(['nv-tab', 'is-active' => $slug === $area]) @if ($slug === $area) aria-current="page" @endif>{{ $item['title'] }}</a>
                @endforeach
            </nav>
            @php($online = collect($servers)->where('online', true)->count())
            <p class="nv-status"><i aria-hidden="true"></i>homelab {{ $online }}/{{ count($servers) }} up</p>
        </header>

        <nav class="nv-side" aria-label="Notes in {{ $areas[$area]['title'] }}">
            <p class="nv-vault">dejunkyp vault</p>
            <p class="nv-side__label">Files</p>
            <p class="nv-folder">{{ $area }} /</p>
            @foreach ($notes->groupBy(fn ($item) => $item->group ?? '') as $group => $groupNotes)
                @if ($group !== '')
                    <p class="nv-folder nv-folder--sub">{{ $group }}</p>
                @endif
                <ul @class(['nv-files', 'nv-files--sub' => $group !== ''])>
                    @foreach ($groupNotes as $item)
                        <li>
                            <a href="{{ $vault->noteUrl($area, $item->slug) }}" @class(['nv-file', 'is-active' => $item->slug === $note->slug]) @if ($item->slug === $note->slug) aria-current="page" @endif>{{ $item->title }}</a>
                        </li>
                    @endforeach
                </ul>
            @endforeach

            @if ($tags)
                <p class="nv-side__label">Tags</p>
                <p class="nv-taglist">
                    @foreach ($tags as $tag)
                        <span class="nv-pill">#{{ $tag }}</span>
                    @endforeach
                </p>
            @endif
        </nav>

        <main class="nv-note">
            <article @class(['nv-note__in', 'nv-display-'.$note->display => $note->display])>
                <p class="nv-crumb">{{ $area }} / {{ $note->title }}.md</p>
                <h1 id="{{ $note->headings[0]['id'] ?? 'title' }}">{!! $note->titleHtml !!}</h1>

                @if ($note->properties)
                    <dl class="nv-props">
                        @foreach ($note->properties as $key => $value)
                            <dt>{{ $key }}</dt>
                            <dd>
                                @if ($key === 'tags')
                                    @foreach ($note->tags as $tag)
                                        <span class="nv-pill">#{{ $tag }}</span>
                                    @endforeach
                                @elseif (\App\Content\Note::isUrl($value))
                                    <a class="nv-prop-link" href="{{ $value }}" rel="noopener">{{ preg_replace('#\Ahttps?://(www\.)?#', '', rtrim($value, '/')) }}</a>
                                @else
                                    {{ $value }}
                                @endif
                            </dd>
                        @endforeach
                    </dl>
                @endif

                <div class="nv-markdown">
                    {!! $note->bodyHtml !!}
                </div>
            </article>
        </main>

        <aside class="nv-right" aria-label="Note info">
            <section>
                <h2 class="nv-side__label">Site graph</h2>
                <div class="nv-graph" data-graph='@json(['nodes' => $graph['nodes'], 'edges' => $graph['edges'], 'current' => $graphCurrent])'></div>
            </section>

            @if (count($note->headings) > 1)
                <section>
                    <h2 class="nv-side__label">Outline</h2>
                    <ul class="nv-outline">
                        @foreach ($note->headings as $heading)
                            <li class="nv-outline__h{{ $heading['level'] }}"><a href="#{{ $heading['id'] }}">{{ $heading['text'] }}</a></li>
                        @endforeach
                    </ul>
                </section>
            @endif

            <section>
                <h2 class="nv-side__label">Linked mentions</h2>
                @forelse ($backlinks as $item)
                    <a class="nv-backlink" href="{{ $vault->noteUrl($area, $item->slug) }}">{{ $item->title }}</a>
                @empty
                    <p class="nv-muted">No linked mentions.</p>
                @endforelse
            </section>
        </aside>
    </div>
</x-layouts.site>
