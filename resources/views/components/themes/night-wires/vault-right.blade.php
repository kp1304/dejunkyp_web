@props(['area', 'note', 'backlinks', 'vault'])

<aside class="nv-right" aria-label="Note info">
    <section>
        <h2 class="nv-side__label">Linked mentions</h2>
        @forelse ($backlinks as $item)
            <a class="nv-backlink" href="{{ $vault->noteUrl($area, $item->slug) }}">{{ $item->title }}</a>
        @empty
            <p class="nv-muted">No linked mentions.</p>
        @endforelse
    </section>
</aside>
