{{-- The home canvas's header and dock. Area pages show them too, around their window, so the homepage stays in view. --}}
@props(['nodes', 'settings', 'current' => null])

<header @class(['nw-header', 'nw-chrome--behind' => $current])>
    <p class="nw-header__name">dejunkyp</p>
    <p class="nw-header__hint">Drag to look around. Scroll or pinch to zoom. Follow a wire.</p>
</header>

<nav @class(['nw-dock', 'nw-chrome--behind' => $current]) aria-label="Jump to">
    <button type="button" class="nw-dock__home" data-canvas-home>Back to PC</button>
    @foreach ($settings['nodes'] as $slug => $layout)
        @isset($nodes[$slug])
            <button type="button" data-focus="{{ $slug }}">{{ $nodes[$slug]['title'] }}</button>
        @endisset
    @endforeach

    @if (count($theme->all()) > 1)
        <span class="nw-dock__themes">
            @foreach ($theme->all() as $key => $option)
                <a href="{{ route('canvas', ['theme' => $key]) }}" @if ($key === $theme->current()) aria-current="true" @endif>{{ $option['name'] }}</a>
            @endforeach
        </span>
    @endif
</nav>
