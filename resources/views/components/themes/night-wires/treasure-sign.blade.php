{{-- The sign for the stop the ship is at: what the link is, why it's here, and the way out. Filled in by treasure-hoard.js. --}}
<section class="nw-sign" data-sign hidden aria-labelledby="nw-sign-title" aria-live="polite">
    <header class="nw-sign__bar">
        <span class="nw-sign__dot" aria-hidden="true"></span>
        <span class="nw-sign__where" data-sign-where></span>
        <button type="button" class="nw-sign__close" data-sign-close aria-label="Close the sign and show every trail">&times;</button>
    </header>

    <div class="nw-sign__body">
        <div class="nw-sign__heading">
            <h2 class="nw-sign__title" id="nw-sign-title" data-sign-title></h2>
            <span class="nw-sign__helped" data-sign-helped hidden>helped</span>
        </div>
        <p class="nw-sign__why" data-sign-why></p>
        <div class="nw-sign__actions">
            <a class="nw-sign__go" data-sign-go href="#" target="_blank" rel="noopener noreferrer">Go there <span aria-hidden="true">&#8599;</span></a>
            <span class="nw-sign__host" data-sign-host></span>
            <span class="nw-sign__sail">
                <button type="button" data-sign-prev aria-label="Sail to the previous stop">&#9664;</button>
                <button type="button" data-sign-next aria-label="Sail to the next stop">&#9654;</button>
            </span>
        </div>
    </div>
</section>
