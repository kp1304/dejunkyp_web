{{--
    The home canvas's header and site.graph, the map you get around with. Area pages show them too, around their windows.
    site.graph is drawn by site-map.js from the live canvas; the list inside is what shows before (or without) it.
--}}
@props(['nodes', 'settings', 'graph', 'current' => null])

@php
    $mapNotes = collect($graph['nodes'])
        ->where('kind', 'note')
        ->map(fn (array $node) => ['area' => $node['parent'], 'label' => $node['label'], 'url' => $node['url']])
        ->values();
    $sizes = [
        'bar' => ['label' => 'Just the bar', 'icon' => 'M2 11h12'],
        'map' => ['label' => 'Small map', 'icon' => 'M3 3h10v8H3z'],
        'big' => ['label' => 'Big map', 'icon' => 'M1 5V1h4M11 1h4v4M15 9v4h-4M5 13H1V9'],
    ];
@endphp

<header @class(['nw-header', 'nw-chrome--behind' => $current])>
    <p class="nw-header__name">dejunkyp</p>
    <p class="nw-header__hint">Drag to look around. Scroll or pinch to zoom. Follow a wire.</p>
</header>

<section class="nw-map is-bar" data-site-map='@json(['notes' => $mapNotes], JSON_INVALID_UTF8_SUBSTITUTE)' aria-labelledby="nw-map-title">
    <div class="nw-map__body" data-site-map-body>
        <ul class="nw-map__list">
            @foreach ($settings['nodes'] as $slug => $layout)
                @isset($nodes[$slug])
                    <li><a href="{{ $nodes[$slug]['url'] ?? route('canvas').'#'.$slug }}">{{ $nodes[$slug]['title'] }}</a></li>
                @endisset
            @endforeach
        </ul>
    </div>

    <footer class="nw-map__bar" data-site-map-bar>
        <svg class="nw-map__icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" fill="#36bcf7"/><circle cx="5" cy="6" r="2" fill="#ff7a1a"/><circle cx="19" cy="7" r="2" fill="#36bcf7"/><circle cx="6" cy="19" r="2" fill="#ff7a1a"/><path d="M12 12 5 6M12 12l7-5M12 12l-6 7" stroke="#9fb0d6" stroke-width="1.5"/></svg>
        <h2 class="nw-map__title" id="nw-map-title">site.graph</h2>
        <span class="nw-map__status" data-site-map-status></span>

        @if (count($theme->all()) > 1)
            <span class="nw-map__themes">
                @foreach ($theme->all() as $key => $option)
                    <a href="{{ route('canvas', ['theme' => $key]) }}" @if ($key === $theme->current()) aria-current="true" @endif>{{ $option['name'] }}</a>
                @endforeach
            </span>
        @endif

        <div class="nw-map__sizes" role="group" aria-label="site.graph size">
            @foreach ($sizes as $size => $option)
                <button type="button" data-map-size="{{ $size }}" aria-pressed="{{ $size === 'bar' ? 'true' : 'false' }}" aria-label="{{ $option['label'] }}" title="{{ $option['label'] }}">
                    <svg viewBox="0 0 16 14" aria-hidden="true"><path d="{{ $option['icon'] }}"/></svg>
                </button>
            @endforeach
        </div>
    </footer>
</section>

<div class="nw-map-backdrop" data-site-map-backdrop hidden></div>
