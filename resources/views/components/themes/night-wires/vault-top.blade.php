@props(['area', 'areas', 'servers'])

<header class="nv-top">
    <span class="nv-dots" aria-hidden="true"><i></i><i></i><i></i></span>
    <a class="nv-home" href="{{ route('canvas') }}#{{ $area }}">Back to PC</a>
    <nav class="nv-tabs" aria-label="Site areas">
        @foreach ($areas as $slug => $item)
            <a href="{{ $item['url'] }}" @class(['nv-tab', 'is-active' => $slug === $area]) @if ($slug === $area) aria-current="page" @endif>{{ $item['title'] }}</a>
        @endforeach
    </nav>
    @php($online = collect($servers)->where('online', true)->count())
    <p class="nv-status"><i aria-hidden="true"></i>homelab {{ $online }}/{{ count($servers) }} up</p>
</header>
