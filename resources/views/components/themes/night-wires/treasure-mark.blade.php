@props(['position', 'target', 'label'])

<button
    type="button"
    class="nw-x"
    data-treasure
    data-focus="{{ $target }}"
    style="left: {{ $position['x'] }}px; top: {{ $position['y'] }}px;"
    aria-label="Follow the treasure to {{ $label }}"
></button>
