{{--
    Awesome links as pixel islands: one island per category, out in the sea around everything else on the canvas,
    its links listed on it. The harbor is the X near the PC; a dashed route runs from it to each island.
    link-islands.js draws the islands and routes and places them (or where they were pinned on /edit/links);
    until then they stay hidden. Clicking an island's name, a link or a route sails the ship there.
--}}
@props(['categories', 'harbor', 'colors' => [], 'pins' => [], 'editing' => false])

@php
    $colors = $colors ?: ['#36bcf7'];
@endphp

<div @class(['nw-isles', 'is-editing' => $editing]) data-isles data-harbor-x="{{ $harbor['x'] }}" data-harbor-y="{{ $harbor['y'] }}" @if ($editing) data-editing @endif>
    <svg class="nw-isles__routes" data-routes aria-hidden="true"></svg>

    <span class="nw-isles__harbor" style="left: {{ $harbor['x'] }}px; top: {{ $harbor['y'] }}px;" aria-hidden="true">&gt; harbor</span>

    @foreach ($categories as $index => $category)
        @php
            $count = count($category['links']);
        @endphp
        <section
            class="nw-isle"
            data-island="{{ $category['slug'] }}"
            data-name="{{ $category['name'] }}"
            @isset($pins[$category['slug']]) data-pin-x="{{ $pins[$category['slug']]['x'] }}" data-pin-y="{{ $pins[$category['slug']]['y'] }}" @endisset
            style="--loot: {{ $colors[$index % count($colors)] }};"
            aria-label="{{ $category['name'] }} island, {{ $count }} {{ Str::plural('link', $count) }}"
        >
            <svg class="nw-isle__land" data-land aria-hidden="true"></svg>

            <button type="button" class="nw-isle__name" data-island-name aria-label="Sail to {{ $category['name'] }} island">[{{ Str::upper($category['name']) }}]</button>

            @foreach ($category['links'] as $stop => $link)
                <button
                    type="button"
                    class="nw-isle__link"
                    data-stop
                    data-trail="{{ $category['slug'] }}"
                    data-link="{{ $link->slug }}"
                    data-url="{{ $link->url }}"
                    data-host="{{ $link->host }}"
                    data-why="{{ $link->why }}"
                    @if ($link->helped) data-helped @endif
                    aria-label="{{ $category['name'] }}, stop {{ $stop + 1 }}: {{ $link->title }}"
                ><span class="nw-isle__num" aria-hidden="true">{{ str_pad((string) ($stop + 1), 2, '0', STR_PAD_LEFT) }}</span> <span class="nw-isle__title">{{ $link->title }}</span>@if ($link->helped)<span class="nw-isle__helped" aria-hidden="true">*</span>@endif</button>
            @endforeach
        </section>
    @endforeach

    <span class="nw-ship" data-ship hidden aria-hidden="true">
        <svg width="92" height="80" viewBox="0 0 92 80">
            <g class="nw-ship__bob">
                <path d="M46 6V52" stroke="#000" stroke-width="5" stroke-linecap="round"/>
                <path d="M48 10Q74 26 48 46Z" fill="#f4f1ff" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
                <path d="M43 14Q24 30 43 46Z" fill="#e6e1ff" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
                <path class="nw-ship__flag" d="M46 5L60 9L46 13Z" stroke="#000" stroke-width="2" stroke-linejoin="round"/>
                <path d="M6 50H86L74 68H18Z" fill="#8a5a2b" stroke="#000" stroke-width="3.5" stroke-linejoin="round"/>
                <path d="M12 57H80" stroke="#5e3b1a" stroke-width="3"/>
                <circle cx="30" cy="62" r="2.5"/><circle cx="46" cy="62" r="2.5"/><circle cx="62" cy="62" r="2.5"/>
            </g>
            <path d="M0 74Q8 68 16 74T32 74T48 74T64 74T80 74T96 74" fill="none" stroke="#36bcf7" stroke-width="3.5" stroke-linecap="round"/>
        </svg>
    </span>
</div>
