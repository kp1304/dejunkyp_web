{{-- An area's notes as rows in a database client: tables on the left, a query, the result grid and the open record. --}}
@php
    $rows = $notes->reject(fn ($item) => $item->isIndex());
    $tables = $rows->groupBy(fn ($item) => $item->group ?? '');
    $tableName = fn (string $group) => Str::slug($group, '_');
@endphp

<x-layouts.site :title="$note->title.' - dejunkyp'" class="nv-page">
    <x-themes.night-wires.canvas-world :nodes="$canvasNodes" :servers="$servers" :settings="$settings" :current="$area" />
    <x-themes.night-wires.canvas-chrome :nodes="$canvasNodes" :settings="$settings" :current="$area" />

    <div data-area-window="{{ $area }}" class="nv-app nd-app" style="view-transition-name: area-{{ $area }}">
        <x-themes.night-wires.vault-top :area="$area" :areas="$areas" :servers="$servers" />

        <nav class="nv-side nd-schema" aria-label="Tables in {{ $areas[$area]['title'] }}">
            <p class="nd-conn"><i aria-hidden="true"></i>dejunkyp_db</p>
            <p class="nv-side__label">Tables</p>
            <ul class="nd-tables">
                <li>
                    <a href="{{ $vault->noteUrl($area, $area) }}" @class(['nd-table', 'is-active' => $note->isIndex()]) @if ($note->isIndex()) aria-current="page" @endif>
                        {{ $area }} <span>{{ $rows->count() }}</span>
                    </a>
                    <ul>
                        @foreach ($tables as $group => $groupRows)
                            @continue($group === '')
                            <li><a class="nd-view" href="#{{ $tableName($group) }}">{{ $tableName($group) }} <span>{{ $groupRows->count() }}</span></a></li>
                        @endforeach
                    </ul>
                </li>
            </ul>

            <p class="nv-side__label">Columns</p>
            <ul class="nd-columns">
                <li>title <span>text</span></li>
                @foreach ($columns as $column)
                    <li>{{ $column }} <span>text</span></li>
                @endforeach
            </ul>
        </nav>

        <main class="nd-main">
            <section class="nd-editor" aria-label="Query">
                <p class="nd-editor__tab">{{ $area }}.sql</p>
                <pre><code><span class="nd-kw">SELECT</span> title, {{ implode(', ', $columns) }}
  <span class="nd-kw">FROM</span> {{ $area }}
 <span class="nd-kw">ORDER BY</span> `group`;@unless ($note->isIndex())

<span class="nd-comment">-- open record: <span class="nd-str">'{{ $note->slug }}'</span></span>@endunless</code></pre>
            </section>

            <section class="nd-grid" aria-label="Result">
                <table>
                    <thead>
                        <tr>
                            <th scope="col" class="nd-rownum"><span class="sr-only">Row</span></th>
                            <th scope="col">title</th>
                            @foreach ($columns as $column)
                                <th scope="col">{{ $column }}</th>
                            @endforeach
                        </tr>
                    </thead>
                    @foreach ($tables as $group => $groupRows)
                        <tbody @if ($group !== '') id="{{ $tableName($group) }}" @endif>
                            @if ($group !== '')
                                <tr class="nd-grid__group">
                                    <th scope="colgroup" colspan="{{ count($columns) + 2 }}">{{ $tableName($group) }}</th>
                                </tr>
                            @endif
                            @foreach ($groupRows as $item)
                                <tr @class(['is-current' => $item->slug === $note->slug])>
                                    <td class="nd-rownum">{{ $rows->keys()->search($item->slug) + 1 }}</td>
                                    <th scope="row">
                                        <a href="{{ $vault->noteUrl($area, $item->slug) }}" @if ($item->slug === $note->slug) aria-current="page" @endif>{{ $item->title }}</a>
                                    </th>
                                    @foreach ($columns as $column)
                                        <td>
                                            @if (($item->properties[$column] ?? '') === '')
                                                <span class="nd-null">NULL</span>
                                            @else
                                                <x-themes.night-wires.prop-value :note="$item" :key="$column" />
                                            @endif
                                        </td>
                                    @endforeach
                                </tr>
                            @endforeach
                        </tbody>
                    @endforeach
                </table>
            </section>

            <p class="nd-statusbar">{{ $rows->count() }} {{ Str::plural('row', $rows->count()) }} in set <span>read only</span></p>

            <article class="nd-record">
                <p class="nd-record__label">{{ $note->isIndex() ? 'README' : 'Record' }}</p>
                <h1 id="{{ $note->headings[0]['id'] ?? 'title' }}">{!! $note->titleHtml !!}</h1>

                @if ($note->properties)
                    <dl class="nd-fields">
                        @foreach (array_keys($note->properties) as $key)
                            <div>
                                <dt>{{ $key }}</dt>
                                <dd><x-themes.night-wires.prop-value :note="$note" :key="$key" /></dd>
                            </div>
                        @endforeach
                    </dl>
                @endif

                <div class="nv-markdown">
                    {!! $note->bodyHtml !!}
                </div>
            </article>
        </main>

        <x-themes.night-wires.vault-right :area="$area" :note="$note" :backlinks="$backlinks" :vault="$vault" />

        <x-themes.night-wires.graph-window :graph="$graph" :current="$graphCurrent" :layout="$graphLayout" />
    </div>
</x-layouts.site>
