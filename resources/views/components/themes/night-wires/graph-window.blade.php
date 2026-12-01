@props(['graph', 'current', 'layout'])

{{-- The whole-site graph as a small detached program window. --}}
@php($graphData = ['nodes' => $graph['nodes'], 'edges' => $graph['edges'], 'current' => $current, 'layout' => $layout])
{{-- Several area windows can be open at once, each with its own graph: keep the id unique. --}}
@php($titleId = 'nv-gwin-title-'.\Illuminate\Support\Str::slug($current))

<section class="nv-gwin" data-graph-window aria-labelledby="{{ $titleId }}">
    <header class="nv-gwin__bar">
        <span class="nv-gwin__lights" aria-hidden="true"><i></i><i></i><i></i></span>
        <h2 class="nv-gwin__title" id="{{ $titleId }}">site.graph</h2>
        <button type="button" class="nv-gwin__max" data-graph-maximize aria-pressed="false" aria-label="Enlarge site graph">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3"/></svg>
        </button>
    </header>
    <div class="nv-graph" data-graph='@json($graphData, JSON_INVALID_UTF8_SUBSTITUTE)'></div>
</section>
