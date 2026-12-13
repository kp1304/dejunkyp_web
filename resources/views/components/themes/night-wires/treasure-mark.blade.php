{{-- The X on the canvas. It stands in for its area's note: the treasure wire runs to it, site.graph lists it, and it flies the camera to the chest. --}}
@props(['position', 'target', 'label'])

<button
    type="button"
    class="nw-x"
    data-treasure
    data-node="{{ $target }}"
    data-focus="{{ $target }}"
    data-wire="treasure"
    data-tape="orange"
    style="left: {{ $position['x'] }}px; top: {{ $position['y'] }}px;"
    aria-label="Follow the treasure to {{ $label }}"
><span class="nw-note__title sr-only">{{ $label }}</span></button>
