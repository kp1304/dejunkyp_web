{{-- Edit mode for Awesome links (only with CONTENT_EDITING=true): drag an island to pin it, then save. link-islands.js runs it. --}}
<section class="nw-placer" data-placer data-save-url="{{ route('links.placement.update') }}" data-csrf="{{ csrf_token() }}" aria-labelledby="nw-placer-title">
    <header class="nw-placer__bar">
        <h2 class="nw-placer__title" id="nw-placer-title">links.edit</h2>
        <span class="nw-placer__status" data-placer-status role="status">Nothing changed yet</span>
    </header>

    <div class="nw-placer__body">
        <p class="nw-placer__hint">Drag an island to pin it there. Its route redraws to the new spot; islands you don't pin are placed for you. Arrow keys nudge the one you picked (Shift for bigger steps).</p>
        <p class="nw-placer__picked" data-placer-picked>Pick an island.</p>

        <div class="nw-placer__actions">
            <button type="button" class="nw-placer__save" data-placer-save disabled>Save</button>
            <button type="button" data-placer-unpin disabled>Unpin it</button>
            <button type="button" data-placer-unpin-all>Unpin all</button>
            <a href="{{ route('canvas') }}">View the site</a>
        </div>
    </div>
</section>
