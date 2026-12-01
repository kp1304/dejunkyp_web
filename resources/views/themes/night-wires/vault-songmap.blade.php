{{-- Music as one big circle: songs placed by "pulls me in" and "carried by"; size, colour and shape show energy, mood and feel. --}}
@php
    $index = $notes->get($area);
    $closeUrl = route('vault', ['area' => $area] + $filters).($song ? '#song-'.$song->slug : '');
    $noMatches = $filters && $songs->isNotEmpty() && $songs->doesntContain(fn ($item) => $item->matchesFilters);
    $chipUrl = function (string $key, string $value) use ($area, $filters): string {
        $next = $filters;

        if (($next[$key] ?? null) === $value) {
            unset($next[$key]);
        } else {
            $next[$key] = $value;
        }

        return route('vault', ['area' => $area] + $next);
    };
    $songClasses = fn (\App\Content\Song $item) => [
        'nm-song',
        'nm-song--'.$item->traits['energy'],
        'nm-song--'.$item->traits['mood'],
        'nm-song--'.$item->traits['feel'],
        'is-current' => $song?->slug === $item->slug,
        'is-dim' => ! $item->matchesFilters,
    ];
@endphp

<x-layouts.site :title="($song ? $note->title.' - ' : '').($index?->title ?? 'Music').' - dejunkyp'" class="nv-page">
    <x-themes.night-wires.canvas-world :nodes="$canvasNodes" :servers="$servers" :settings="$settings" :current="$area" />
    <x-themes.night-wires.canvas-chrome :nodes="$canvasNodes" :settings="$settings" :current="$area" />

    <div data-area-window="{{ $area }}" class="nv-app nm-app" style="view-transition-name: area-{{ $area }}">
        {{-- While a song window is open, everything behind it is inert. --}}
        <div class="nm-backstage" @if ($song) inert @endif>
        <x-themes.night-wires.vault-top :area="$area" :areas="$areas" :servers="$servers" />

        <main class="nm-main">
            <h1 class="sr-only">{{ $index?->title ?? 'Music' }}</h1>

            <nav class="nm-filters" aria-label="Filter songs">
                @foreach (\App\Content\SongMap::TRAITS as $key => $trait)
                    <p class="nm-filter">
                        <span>{{ $trait['property'] }}</span>
                        @foreach ($trait['values'] as $value)
                            @php($isOn = ($filters[$key] ?? null) === $value)
                            <a href="{{ $chipUrl($key, $value) }}" @class(['nm-chip', 'is-on' => $isOn]) @if ($isOn) aria-current="true" @endif>{{ $value }}</a>
                        @endforeach
                    </p>
                @endforeach
            </nav>

            <div class="nm-stage">
                <div class="nm-map">
                    <svg class="nm-map__lines" viewBox="0 0 100 100" aria-hidden="true">
                        <circle cx="50" cy="50" r="42"/>
                        <line x1="50" y1="8" x2="50" y2="92"/>
                        <line x1="8" y1="50" x2="92" y2="50"/>
                    </svg>
                    <span class="nm-axis nm-axis--top">lyric</span>
                    <span class="nm-axis nm-axis--bottom">vibe</span>
                    <span class="nm-axis nm-axis--left">voice</span>
                    <span class="nm-axis nm-axis--right">instrument</span>
                    <span class="nm-zone nm-zone--tl">storytellers</span>
                    <span class="nm-zone nm-zone--tr">words over beats</span>
                    <span class="nm-zone nm-zone--bl">voice as texture</span>
                    <span class="nm-zone nm-zone--br">pure instrumental</span>

                    @foreach ($songs as $item)
                        <a id="song-{{ $item->slug }}" href="{{ route('vault', ['area' => $area, 'note' => $item->slug] + $filters) }}" @class($songClasses($item)) style="left: {{ $item->x }}%; top: {{ $item->y }}%"
                            title="{{ $item->title }}{{ $item->latin ? ' ('.$item->latin.')' : '' }}{{ $item->shortArtist() ? ', artist '.$item->shortArtist() : '' }}"
                            @if ($song?->slug === $item->slug) aria-current="page" @endif><span class="sr-only">{{ $item->shortTitle() }}{{ $item->shortArtist() ? ', artist '.$item->shortArtist() : '' }}{{ $item->matchesFilters ? '' : ', not matching filters' }}</span></a>
                    @endforeach
                </div>

                @if ($songs->isEmpty())
                    <p class="nm-empty">No songs yet. Add a note to resources/content/{{ $area }}/ to place one here.</p>
                @elseif ($noMatches)
                    <p class="nm-empty">No song matches all of these. <a href="{{ route('vault', ['area' => $area]) }}">Clear filters</a></p>
                @endif
            </div>

            <dl class="nm-legend" aria-label="How to read a dot">
                <div><dt>size</dt><dd>calm <i class="nm-key nm-key--calm"></i><i class="nm-key"></i><i class="nm-key nm-key--intense"></i> intense</dd></div>
                <div><dt>colour</dt><dd>bright <i class="nm-key nm-key--bright"></i><i class="nm-key nm-key--mixed"></i><i class="nm-key nm-key--dark"></i> dark</dd></div>
                <div><dt>shape</dt><dd>simple <i class="nm-key"></i><i class="nm-key nm-key--complex"></i> complex</dd></div>
            </dl>
        </main>

        <x-themes.night-wires.graph-window :graph="$graph" :current="$graphCurrent" :layout="$graphLayout" />
        </div>

        @if ($song)
            <a class="nm-backdrop" href="{{ $closeUrl }}" tabindex="-1" aria-hidden="true"></a>
            <section class="nm-window" role="dialog" aria-modal="true" aria-labelledby="song-title" data-song-window>
                <header class="nm-window__bar">
                    <span class="nv-gwin__lights" aria-hidden="true"><i></i><i></i><i></i></span>
                    <p class="nm-window__name">song.window</p>
                    <a class="nm-window__close" href="{{ $closeUrl }}" aria-label="Close song window" data-song-close>
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg>
                    </a>
                </header>

                <div class="nm-window__body">
                    <div class="nm-window__info">
                        <div class="nm-window__head">
                            <i @class(array_merge($songClasses($song), ['nm-song--icon']))></i>
                            <div>
                                <h2 id="song-title" class="nm-window__title" @if ($song->lang) lang="{{ $song->lang }}" @endif>{{ $song->title }}</h2>
                                @if ($song->latin)
                                    <p class="nm-window__latin">{{ $song->latin }}</p>
                                @endif
                                @if ($song->artist)
                                    <p class="nm-window__artist"><span>artist</span> <span @if ($song->lang) lang="{{ $song->lang }}" @endif>{{ $song->artist }}</span>@if ($song->artistLatin) <small>· {{ $song->artistLatin }}</small>@endif</p>
                                @elseif ($song->artistLatin)
                                    <p class="nm-window__artist"><span>artist</span> {{ $song->artistLatin }}</p>
                                @endif
                            </div>
                        </div>

                        <dl class="nm-traits">
                            @foreach (\App\Content\SongMap::TRAITS as $key => $trait)
                                <div>
                                    <dt>{{ $trait['property'] }}</dt>
                                    <dd>
                                        @foreach ($trait['values'] as $value)
                                            <span @class(['nm-trait', 'is-on' => $song->traits[$key] === $value])>{{ $value }}</span>
                                        @endforeach
                                    </dd>
                                </div>
                            @endforeach
                        </dl>

                        <div class="nv-markdown nm-window__notes">
                            {!! $note->bodyHtml !!}
                        </div>
                    </div>

                    <div class="nm-window__side">
                        @if ($song->youtubeId)
                            <div class="nm-player" data-youtube="{{ $song->youtubeId }}">
                                <button type="button" class="nm-player__play" data-youtube-play aria-label="Load the YouTube player and play {{ $song->shortTitle() }}">
                                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3l8 5-8 5z"/></svg>
                                </button>
                                <small>nothing loads until you press play</small>
                            </div>
                        @endif
                        @if ($song->link)
                            <a class="nv-prop-link nm-window__link" href="{{ $song->link }}" rel="noopener">Open {{ preg_replace('#\Awww\.#', '', parse_url($song->link, PHP_URL_HOST) ?? '') }}</a>
                        @endif

                        @if ($closeSongs->isNotEmpty())
                            <p class="nm-window__label">Sounds close to this</p>
                            <ul class="nm-close">
                                @foreach ($closeSongs as $item)
                                    <li>
                                        <a href="{{ route('vault', ['area' => $area, 'note' => $item->slug] + $filters) }}">
                                            <i @class(array_merge($songClasses($item), ['nm-song--icon']))></i>
                                            <span>{{ $item->shortTitle() }}</span>
                                            @if ($item->shortArtist())
                                                <small>{{ $item->shortArtist() }}</small>
                                            @endif
                                        </a>
                                    </li>
                                @endforeach
                            </ul>
                        @endif
                    </div>
                </div>
            </section>
        @endif
    </div>
</x-layouts.site>
