{{-- The live canvas: PC, switch, notes and wires. On the home page it is the page; behind a vault window it stays live, so dragging outside the window moves it. --}}
@props(['nodes', 'servers', 'settings', 'current' => null, 'editing' => false])

@inject('treasureLinks', 'App\Content\TreasureLinks')
@inject('treasurePlacement', 'App\Content\TreasurePlacement')

@php
    $treasures = isset($nodes['links'], $settings['treasure']) ? $treasureLinks->categories() : [];
@endphp

<{{ $current ? 'div' : 'main' }} @class(['nw-viewport', 'nw-viewport--behind' => $current]) data-canvas tabindex="0" @if ($current) role="region" @endif aria-label="dejunkyp canvas. Drag or use the arrow keys to move, scroll, pinch or plus and minus to zoom.">
    <div class="nw-world" data-world>
        <svg class="nw-wires" data-wires aria-hidden="true"></svg>

        <x-themes.night-wires.pc />

        <x-themes.night-wires.network-switch :position="$settings['switch']" :nodes="$settings['nodes']" />

        @foreach ($settings['nodes'] as $slug => $layout)
            {{-- A treasure area has no note: its X mark stands in for it (below). --}}
            @if (isset($nodes[$slug]) && $layout['wire'] !== 'treasure')
                {{-- The open area's note is hidden (its window is open) and gives its transition name to the window. --}}
                <x-themes.night-wires.note :slug="$slug" :node="$nodes[$slug]" :layout="$layout" :open="$slug === $current" />
            @endif
        @endforeach

        @isset($nodes['links'])
            <x-themes.night-wires.treasure-mark :position="$settings['treasure']" target="links" :label="$nodes['links']['title']" />
        @endisset

        @if ($treasures)
            <x-themes.night-wires.link-islands :categories="$treasures" :harbor="$settings['treasure']" :colors="$settings['islands']['colors'] ?? []" :pins="$treasurePlacement->all()['islands']" :editing="$editing" />
        @endif
    </div>

    @if ($treasures)
        <x-themes.night-wires.treasure-sign />
    @endif
</{{ $current ? 'div' : 'main' }}>
