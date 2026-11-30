@props(['servers' => [], 'position'])

@php
    $online = collect($servers)->where('online', true)->count();
@endphp

<div class="nw-switch" data-switch style="left: {{ $position['x'] }}px; top: {{ $position['y'] }}px;">
    <ul class="nw-switch__ports" aria-label="Servers">
        @foreach ($servers as $server)
            <li @class(['nw-switch__port', 'is-online' => $server['online']]) title="{{ $server['name'] }}: {{ $server['online'] ? 'online' : 'sleeping' }}">
                <span class="sr-only">{{ $server['name'] }} {{ $server['online'] ? 'online' : 'sleeping' }}</span>
            </li>
        @endforeach
    </ul>
    <p class="nw-switch__label">switch {{ $online }}/{{ count($servers) }} up</p>
</div>
