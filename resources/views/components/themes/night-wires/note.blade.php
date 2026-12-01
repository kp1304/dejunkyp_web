@props(['slug', 'node', 'layout'])

@php
    $tag = $node['url'] ? 'a' : 'button';
@endphp

<{{ $tag }}
    @if ($node['url']) href="{{ $node['url'] }}" @else type="button" @endif
    class="nw-note nw-note--{{ $layout['wire'] }}"
    data-node="{{ $slug }}"
    data-focus="{{ $slug }}"
    data-wire="{{ $layout['wire'] }}"
    data-tape="{{ $layout['tape'] ?? 'blue' }}"
    @isset($layout['port']) data-port="{{ $layout['port'] }}" @endisset
    style="left: {{ $layout['x'] }}px; top: {{ $layout['y'] }}px; --tilt: {{ $layout['tilt'] ?? 0 }}deg; --tape: var(--color-dj-{{ $layout['tape'] ?? 'blue' }});"
>
    <span class="nw-note__paper" style="view-transition-name: area-{{ $slug }}">
        @if ($layout['wire'] === 'tangle')
            <span class="nw-note__tape" aria-hidden="true"></span>
        @endif
        @isset($layout['port'])
            <span class="nw-note__port" aria-hidden="true">port {{ $layout['port'] }}</span>
        @endisset
        <span class="nw-note__title">{{ $node['title'] }}</span>
        <span class="nw-note__summary">{{ $node['summary'] }}</span>
        @if ($node['url'])
            <span class="nw-note__open">Open &rarr;</span>
        @endif
    </span>
</{{ $tag }}>
