@props(['servers' => []])

@php
    $online = collect($servers)->where('online', true)->count();
@endphp

<div class="nw-pc" data-pc>
    <div class="nw-pc__bezel">
        <div class="nw-pc__screen">
            <p class="nw-pc__hi">dejunkyp OS</p>
            <p>&gt; dj kp ........ ok</p>
            <p>&gt; loading game.exe</p>
            <p>&gt; homelab: {{ $online }}/{{ count($servers) }} up</p>
            <p>&gt; ready to help<span class="nw-pc__cursor" aria-hidden="true"></span></p>
        </div>
        <span class="nw-pc__power" aria-hidden="true"></span>
    </div>
    <div class="nw-pc__neck" aria-hidden="true"></div>
    <div class="nw-pc__base" aria-hidden="true"></div>
</div>
