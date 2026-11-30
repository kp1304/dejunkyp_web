<x-layouts.site title="dejunkyp" class="nw-canvas-page">
    <header class="nw-header">
        <p class="nw-header__name">dejunkyp</p>
        <p class="nw-header__hint">Drag to look around. Scroll or pinch to zoom. Follow a wire.</p>
    </header>

    <main class="nw-viewport" data-canvas tabindex="0" aria-label="dejunkyp canvas. Drag or use the arrow keys to move, scroll, pinch or plus and minus to zoom.">
        <div class="nw-world" data-world>
            <svg class="nw-wires" data-wires aria-hidden="true"></svg>

            <x-themes.night-wires.pc :servers="$servers" />

            <x-themes.night-wires.network-switch :servers="$servers" :position="$settings['switch']" />

            @foreach ($settings['nodes'] as $slug => $layout)
                @isset($nodes[$slug])
                    <x-themes.night-wires.note :slug="$slug" :node="$nodes[$slug]" :layout="$layout" />
                @endisset
            @endforeach

            @isset($nodes['links'])
                <x-themes.night-wires.treasure-mark :position="$settings['treasure']" target="links" :label="$nodes['links']['title']" />
            @endisset
        </div>
    </main>

    <nav class="nw-dock" aria-label="Jump to">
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
</x-layouts.site>
