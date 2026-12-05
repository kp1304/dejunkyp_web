{{-- The live canvas: PC, switch, notes and wires. On the home page it is the page; behind a vault window it stays live, so dragging outside the window moves it. --}}
@props(['nodes', 'servers', 'settings', 'current' => null, 'editing' => false])

@inject('treasureLinks', 'App\Content\TreasureLinks')
@inject('treasurePlacement', 'App\Content\TreasurePlacement')

@php
    $treasures = isset($nodes['links'], $settings['treasure']) ? $treasureLinks->categories() : [];
    $hoardColors = $settings['hoard']['colors'] ?? ['#36bcf7'];
@endphp

<{{ $current ? 'div' : 'main' }} @class(['nw-viewport', 'nw-viewport--behind' => $current]) data-canvas tabindex="0" @if ($current) role="region" @endif aria-label="dejunkyp canvas. Drag or use the arrow keys to move, scroll, pinch or plus and minus to zoom.">
    <div class="nw-world" data-world>
        <svg class="nw-wires" data-wires aria-hidden="true"></svg>

        <x-themes.night-wires.pc :servers="$servers" />

        <x-themes.night-wires.network-switch :servers="$servers" :position="$settings['switch']" />

        @foreach ($settings['nodes'] as $slug => $layout)
            @isset($nodes[$slug])
                {{-- The open area's note is hidden (its window is open) and gives its transition name to the window. --}}
                <x-themes.night-wires.note :slug="$slug" :node="$nodes[$slug]" :layout="$layout" :open="$slug === $current">
                    @if ($slug === 'links' && $treasures)
                        <x-slot:legend>
                            <ul class="nw-note__legend" aria-label="Treasures">
                                @foreach ($treasures as $index => $category)
                                    <li>
                                        <button type="button" class="nw-note__treasure" data-hoard-goto="{{ $category['slug'] }}" style="--loot: {{ $hoardColors[$index % count($hoardColors)] }};">
                                            <span class="nw-note__treasure-dot" aria-hidden="true"></span>
                                            {{ $category['name'] }}
                                            <small>{{ count($category['links']) }}</small>
                                        </button>
                                    </li>
                                @endforeach
                            </ul>
                        </x-slot:legend>
                    @endif
                </x-themes.night-wires.note>
            @endisset
        @endforeach

        @isset($nodes['links'])
            <x-themes.night-wires.treasure-mark :position="$settings['treasure']" target="links" :label="$nodes['links']['title']" />
        @endisset

        @if ($treasures)
            <x-themes.night-wires.treasure-hoard :categories="$treasures" :chest="$settings['treasure']" :hoard="$settings['hoard'] ?? []" :pins="$treasurePlacement->all()" :editing="$editing" />
        @endif
    </div>

    @if ($treasures)
        <x-themes.night-wires.treasure-sign />
    @endif
</{{ $current ? 'div' : 'main' }}>
