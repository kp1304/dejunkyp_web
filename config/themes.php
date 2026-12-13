<?php

/*
|--------------------------------------------------------------------------
| Site themes
|--------------------------------------------------------------------------
|
| A theme owns the look: its Blade views (resources/views/themes/{key}),
| its components (resources/views/components/themes/{key}), its CSS and
| its wire drawing script. It never owns content. When a new idea comes
| along, add a new theme here instead of replacing an old one.
|
| Each node's layout says where the theme places that piece of content on
| the canvas (top-left corner in canvas pixels, the PC sits around 0,0)
| and which wire style leads to it: "lan", "tangle" or "treasure".
|
*/

return [

    'default' => env('SITE_THEME', 'night-wires'),

    'cookie' => 'site_theme',

    'themes' => [

        'night-wires' => [
            'name' => 'Night Wires',
            'description' => 'A PC booting at night. Tidy LAN cables, tangled wires and a treasure path lead to taped notes.',
            'nodes' => [
                'about' => ['x' => -760, 'y' => -400, 'wire' => 'tangle', 'tilt' => -5, 'tape' => 'lilac'],
                'music' => ['x' => -720, 'y' => 250, 'wire' => 'tangle', 'tilt' => 6, 'tape' => 'orange'],
                'projects' => ['x' => 620, 'y' => -360, 'wire' => 'lan', 'port' => 2],
                'blog' => ['x' => 620, 'y' => -70, 'wire' => 'lan', 'port' => 1],
                'links' => ['x' => 60, 'y' => 560, 'wire' => 'treasure', 'tilt' => -3],
            ],
            'switch' => ['x' => 300, 'y' => -460],
            'treasure' => ['x' => 470, 'y' => 368],
            // Awesome links: one pixel island per category, out in the sea around
            // everything else. Each island takes the next colour, in this order.
            'islands' => [
                'colors' => ['#ff7a1a', '#36bcf7', '#b48cff', '#2fdc6b', '#ffd25a', '#ff6fae', '#7ee0d2', '#9fb0ff'],
            ],
            // How the theme draws each area's vault page. "notes" is the Obsidian
            // look; "database" shows the notes as rows in a database client;
            // "songmap" places songs on a circle by their five words.
            // "skilltree" turns posts into an RPG character: EXP, levels and a skill tree.
            'areas' => [
                'projects' => ['layout' => 'database', 'columns' => ['role', 'kind', 'by', 'tech']],
                'music' => ['layout' => 'songmap'],
                'blog' => ['layout' => 'skilltree'],
            ],
        ],

    ],

];
