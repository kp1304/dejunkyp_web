@props(['area'])

{{-- An area window's title bar: only closing. The red light and the button on the right both close it. --}}
<header class="nv-top">
    <span class="nv-dots">
        <a class="nv-dots__close" data-window-close href="{{ route('canvas') }}#{{ $area }}" tabindex="-1" aria-label="Close this window"></a>
        <i aria-hidden="true"></i><i aria-hidden="true"></i>
    </span>
    <a class="nv-home" data-window-close href="{{ route('canvas') }}#{{ $area }}" aria-label="Close this window, back to the canvas"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg>close</a>
</header>
