@props(['slug', 'node', 'layout', 'open' => false, 'legend' => null])

@php
    // A note with a legend holds its own buttons, so the note itself can't be one: its heading is.
    $tag = $legend ? 'div' : ($node['url'] ? 'a' : 'button');
@endphp

<{{ $tag }}
    @if ($legend) tabindex="-1" @elseif ($node['url']) href="{{ $node['url'] }}" @else type="button" @endif
    @class(['nw-note', 'nw-note--'.$layout['wire'], 'nw-note--legend' => $legend, 'is-open' => $open])
    data-node="{{ $slug }}"
    @unless ($legend) data-focus="{{ $slug }}" @endunless
    data-wire="{{ $layout['wire'] }}"
    data-tape="{{ $layout['tape'] ?? 'blue' }}"
    @isset($layout['port']) data-port="{{ $layout['port'] }}" @endisset
    style="left: {{ $layout['x'] }}px; top: {{ $layout['y'] }}px; --tilt: {{ $layout['tilt'] ?? 0 }}deg; --tape: var(--color-dj-{{ $layout['tape'] ?? 'blue' }});"
>
    <span class="nw-note__paper" data-transition-name="area-{{ $slug }}" @unless ($open) style="view-transition-name: area-{{ $slug }}" @endunless>
        @if ($layout['wire'] === 'tangle')
            <span class="nw-note__tape" aria-hidden="true"></span>
        @endif
        @isset($layout['port'])
            <span class="nw-note__port" aria-hidden="true">port {{ $layout['port'] }}</span>
        @endisset
        @if ($legend)
            <button type="button" class="nw-note__head" data-focus="{{ $slug }}">
                <span class="nw-note__title">{{ $node['title'] }}</span>
                <span class="nw-note__summary">{{ $node['summary'] }}</span>
            </button>
            {{ $legend }}
        @else
            <span class="nw-note__title">{{ $node['title'] }}</span>
            <span class="nw-note__summary">{{ $node['summary'] }}</span>
            @if ($node['url'])
                <span class="nw-note__open">Open &rarr;</span>
            @endif
        @endif
    </span>
</{{ $tag }}>
