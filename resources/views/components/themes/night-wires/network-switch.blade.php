{{-- The switch's front panel. The PC's cable plugs into the uplink and each LAN note's cable into its numbered port; a port's light is on while a cable is plugged in. --}}
@props(['position', 'nodes' => []])

@php
    $linkedPorts = collect($nodes)->pluck('port')->filter()->map(fn ($port) => (int) $port)->all();
    $portCount = max([$position['ports'] ?? 4, ...$linkedPorts]);
@endphp

<div class="nw-switch" data-switch style="left: {{ $position['x'] }}px; top: {{ $position['y'] }}px;">
    <div class="nw-switch__uplink">
        <span class="nw-switch__number"><span class="nw-switch__led is-on" aria-hidden="true"></span>UP</span>
        <span class="nw-switch__socket is-linked" data-switch-port="uplink"></span>
    </div>
    <ul class="nw-switch__ports" aria-label="Switch ports">
        @foreach (range(1, $portCount) as $port)
            @php($isLinked = in_array($port, $linkedPorts, true))
            <li class="nw-switch__port">
                <span class="nw-switch__number">
                    <span @class(['nw-switch__led', 'is-on' => $isLinked]) aria-hidden="true"></span>{{ $port }}
                </span>
                <span @class(['nw-switch__socket', 'is-linked' => $isLinked]) data-switch-port="{{ $port }}"></span>
                <span class="sr-only">Port {{ $port }} {{ $isLinked ? 'connected' : 'empty' }}</span>
            </li>
        @endforeach
    </ul>
</div>
