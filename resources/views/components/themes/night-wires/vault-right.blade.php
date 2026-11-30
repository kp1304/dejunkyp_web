@props(['area', 'note', 'backlinks', 'vault'])

<aside class="nv-right" aria-label="Note info">
    @if (count($note->headings) > 1)
        <section>
            <h2 class="nv-side__label">Outline</h2>
            <ul class="nv-outline">
                @foreach ($note->headings as $heading)
                    <li class="nv-outline__h{{ $heading['level'] }}"><a href="#{{ $heading['id'] }}">{{ $heading['text'] }}</a></li>
                @endforeach
            </ul>
        </section>
    @endif

    <section>
        <h2 class="nv-side__label">Linked mentions</h2>
        @forelse ($backlinks as $item)
            <a class="nv-backlink" href="{{ $vault->noteUrl($area, $item->slug) }}">{{ $item->title }}</a>
        @empty
            <p class="nv-muted">No linked mentions.</p>
        @endforelse
    </section>
</aside>
