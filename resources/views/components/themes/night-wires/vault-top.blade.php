@props(['area'])

{{-- An area window's title bar. The green light and "focus" fly the camera back to this window; "maximize" fills the screen with it; the red light and "close" close it. --}}
<header class="nv-top">
    <span class="nv-dots">
        <a class="nv-dots__close" data-window-close href="{{ route('canvas') }}#{{ $area }}" tabindex="-1" aria-label="Close this window"></a>
        <i aria-hidden="true"></i>
        <button type="button" class="nv-dots__focus" data-window-focus tabindex="-1" aria-label="Focus this window"></button>
    </span>
    <button type="button" class="nv-focus" data-window-focus aria-label="Focus this window: fly the canvas back to it"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3"/><circle cx="8" cy="8" r="2"/></svg>focus</button>
    <button type="button" class="nv-focus nv-maximize" data-window-maximize aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="nv-maximize__grow" d="M2 2h12v12H2z"/><path class="nv-maximize__shrink" d="M5 2h9v9M2 5h9v9H2z"/></svg><span data-window-maximize-label>maximize</span></button>
    <a class="nv-home" data-window-close href="{{ route('canvas') }}#{{ $area }}" aria-label="Close this window, back to the canvas"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg>close</a>
</header>
