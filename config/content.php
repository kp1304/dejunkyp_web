<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Vault path
    |--------------------------------------------------------------------------
    |
    | Folder of Markdown notes, one sub-folder per site area (about,
    | projects, music, blog, links). Notes use Obsidian syntax: properties
    | at the top, [[links]], ==highlights== and > [!type] callouts.
    |
    */

    'path' => resource_path('content'),

    /*
    |--------------------------------------------------------------------------
    | Editing pages
    |--------------------------------------------------------------------------
    |
    | Turns on the pages that change content files, such as /edit/links for
    | pinning Awesome links by hand. Set CONTENT_EDITING=true only on your
    | own machine: off, those pages are not found.
    |
    */

    'editing' => (bool) env('CONTENT_EDITING', false),

];
