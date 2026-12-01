<x-layouts.site :title="$note->title.' - dejunkyp'" class="nv-page">
    <x-themes.night-wires.canvas-world :nodes="$canvasNodes" :servers="$servers" :settings="$settings" :current="$area" />
    <x-themes.night-wires.canvas-chrome :nodes="$canvasNodes" :settings="$settings" :current="$area" />

    <div data-area-window="{{ $area }}" class="nv-app" style="view-transition-name: area-{{ $area }}">
        <x-themes.night-wires.vault-top :area="$area" :areas="$areas" :servers="$servers" />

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
                        @foreach (array_keys($note->properties) as $key)
                            <dt>{{ $key }}</dt>
                            <dd><x-themes.night-wires.prop-value :note="$note" :key="$key" /></dd>
                        @endforeach
                    </dl>
                @endif

                <div class="nv-markdown">
                    {!! $note->bodyHtml !!}
                </div>
            </article>
        </main>

        <x-themes.night-wires.vault-right :area="$area" :note="$note" :backlinks="$backlinks" :vault="$vault" />

        <x-themes.night-wires.graph-window :graph="$graph" :current="$graphCurrent" :layout="$graphLayout" />
    </div>
</x-layouts.site>
