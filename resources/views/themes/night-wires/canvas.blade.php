<x-layouts.site title="dejunkyp" class="nw-canvas-page">
    <x-themes.night-wires.canvas-world :nodes="$nodes" :servers="$servers" :settings="$settings" :editing="$editing ?? false" />

    <x-themes.night-wires.canvas-chrome :nodes="$nodes" :settings="$settings" :graph="$graph" />

    @if ($editing ?? false)
        <x-themes.night-wires.placement-toolbar />
    @endif
</x-layouts.site>
