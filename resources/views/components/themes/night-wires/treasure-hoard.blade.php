{{--
    Awesome links on the canvas: the chest lies tipped over on the X, one treasure per category fell out beside it,
    and each treasure's trail sweeps across the homepage past its links. treasure-hoard.js places everything and
    draws the trails; until then the pieces stay hidden. Clicking a trail, a treasure or a stop sails the ship there.
--}}
@props(['categories', 'chest', 'hoard', 'pins' => ['treasures' => [], 'stops' => []], 'editing' => false])

@php
    $loot = [
        'gem' => ['M24 14H56L70 32L40 74L10 32Z', 'M10 32H70M24 14L32 32L40 74M56 14L48 32L40 74M32 32L40 14L48 32'],
        'barrel' => ['M20 10Q12 43 20 76H60Q68 43 60 10Z', 'M17 26H63M16 60H64M40 10V76'],
        'crate' => ['M10 20H70V74H10Z', 'M10 38H70M10 56H70M10 20L70 74'],
        'potion' => ['M32 8H48V26Q68 34 66 56Q64 76 40 76Q16 76 14 56Q12 34 32 26Z', 'M29 8H51M17 50Q40 42 63 50M40 58V60'],
        'urn' => ['M28 8H52Q50 18 56 26Q72 42 60 64Q56 72 50 76H30Q24 72 20 64Q8 42 24 26Q30 18 28 8Z', 'M21 36H59M20 58H60M30 46L36 50L42 46L48 50'],
        'scroll' => ['M12 22H64V70H12Z', 'M12 22Q4 28 12 34M64 58Q72 64 64 70M22 38L32 46L42 40L54 52M50 48L58 56M58 48L50 56'],
        'sack' => ['M26 32Q6 46 10 64Q14 77 40 77Q66 77 70 64Q74 46 54 32L60 14L48 20L40 10L32 20L20 14Z', 'M26 32H54M34 54H46M40 48V60'],
        'pot' => ['M20 28H60Q74 52 62 76H18Q6 52 20 28Z', 'M17 28H63M24 22A6 6 0 1 0 36 22A6 6 0 1 0 24 22M38 18A6 6 0 1 0 50 18A6 6 0 1 0 38 18M48 24A5 5 0 1 0 58 24A5 5 0 1 0 48 24M22 46H58'],
        'coffer' => ['M10 36V24Q40 6 70 24V36H10ZM10 36H70V74H10Z', 'M10 36H70M35 42H45V54H35ZM24 15V36M56 15V36'],
    ];
    $kinds = $hoard['loot'] ?? array_keys($loot);
    // Same order as the legend on the Awesome links note (canvas-world).
    $colors = $hoard['colors'] ?? ['#36bcf7'];
@endphp

<div @class(['nw-hoard', 'is-editing' => $editing]) data-hoard data-chest-x="{{ $chest['x'] }}" data-chest-y="{{ $chest['y'] }}" @if ($editing) data-editing @endif>
    <svg class="nw-trails" data-trails aria-hidden="true"></svg>

    <span class="nw-chest" style="left: {{ $chest['x'] }}px; top: {{ $chest['y'] }}px;" aria-hidden="true">
        <svg width="165" height="146" viewBox="0 0 84 74">
            <circle cx="42" cy="30" r="32" fill="#ffd25a" opacity=".25"/>
            <circle cx="30" cy="26" r="5" fill="#ffd25a" stroke="#000" stroke-width="2"/>
            <circle cx="46" cy="20" r="5" fill="#ffd25a" stroke="#000" stroke-width="2"/>
            <circle cx="56" cy="28" r="4" fill="#ffd25a" stroke="#000" stroke-width="2"/>
            <rect x="8" y="34" width="68" height="36" rx="4" fill="#8a5a2b" stroke="#000" stroke-width="3"/>
            <rect x="8" y="46" width="68" height="7" fill="#5e3b1a" stroke="#000" stroke-width="2"/>
            <g class="nw-chest__lid"><path d="M8 34V22Q42 2 76 22V34Z" fill="#a36a32" stroke="#000" stroke-width="3"/><path d="M38 10V34M46 10V34" stroke="#5e3b1a" stroke-width="3"/></g>
            <rect x="36" y="40" width="12" height="14" rx="2" fill="#ffd25a" stroke="#000" stroke-width="2.5"/>
        </svg>
    </span>

    @foreach ($categories as $index => $category)
        @php
            $kind = $kinds[$index % count($kinds)];
            [$body, $detail] = $loot[$kind] ?? $loot['crate'];
            $count = count($category['links']);
        @endphp

        <button
            type="button"
            class="nw-loot"
            data-loot="{{ $category['slug'] }}"
            data-name="{{ $category['name'] }}"
            @isset($pins['treasures'][$category['slug']]) data-pin-x="{{ $pins['treasures'][$category['slug']]['x'] }}" data-pin-y="{{ $pins['treasures'][$category['slug']]['y'] }}" @endisset
            style="--loot: {{ $colors[$index % count($colors)] }};"
            aria-pressed="false"
            aria-label="{{ $category['name'] }} treasure, {{ $count }} {{ Str::plural('link', $count) }}. Sail its trail."
        >
            <svg class="nw-loot__icon" viewBox="0 0 80 80" aria-hidden="true">
                <circle class="nw-loot__glow" cx="40" cy="44" r="40"/>
                <path class="nw-loot__body" d="{{ $body }}"/>
                <path class="nw-loot__detail" d="{{ $detail }}"/>
            </svg>
            <span class="nw-loot__string" aria-hidden="true"></span>
            <span class="nw-loot__tag">
                <b>{{ $category['name'] }}</b>
                <small>{{ $count }} {{ Str::plural('link', $count) }}</small>
            </span>
        </button>

        @foreach ($category['links'] as $stop => $link)
            <button
                type="button"
                class="nw-stop"
                data-stop
                data-trail="{{ $category['slug'] }}"
                data-link="{{ $link->slug }}"
                @isset($pins['stops'][$link->slug]) data-pin-x="{{ $pins['stops'][$link->slug]['x'] }}" data-pin-y="{{ $pins['stops'][$link->slug]['y'] }}" @endisset
                data-url="{{ $link->url }}"
                data-host="{{ $link->host }}"
                data-why="{{ $link->why }}"
                @if ($link->helped) data-helped @endif
                style="--loot: {{ $colors[$index % count($colors)] }};"
                aria-label="{{ $category['name'] }}, stop {{ $stop + 1 }}: {{ $link->title }}"
            >
                <span class="nw-stop__coin" aria-hidden="true">{{ $stop + 1 }}</span>
                <span class="nw-stop__flag">{{ $link->title }}</span>
            </button>
        @endforeach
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
