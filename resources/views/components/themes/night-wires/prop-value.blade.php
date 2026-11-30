@props(['note', 'key'])

@php($value = $note->properties[$key] ?? '')

@if ($key === 'tags')
    @foreach ($note->tags as $tag)
        <span class="nv-pill">#{{ $tag }}</span>
    @endforeach
@elseif (\App\Content\Note::isUrl($value))
    <a class="nv-prop-link" href="{{ $value }}" rel="noopener">{{ preg_replace('#\Ahttps?://(www\.)?#', '', rtrim($value, '/')) }}</a>
@else
    {{ $value }}
@endif
