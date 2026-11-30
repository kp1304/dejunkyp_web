<?php

namespace App\Content;

/**
 * The site's content, kept apart from any theme so every theme shows
 * the same words. Placeholder text for now: the content step will
 * replace this with real entries.
 */
class SiteContent
{
    /**
     * @return array<string, array{title: string, summary: string}>
     */
    public function nodes(): array
    {
        return [
            'about' => ['title' => 'About me', 'summary' => 'Ex game junky, Twitch mod, now hosting servers and helping people out.'],
            'projects' => ['title' => 'Projects', 'summary' => 'Things I made and projects I back.'],
            'music' => ['title' => 'Music', 'summary' => 'My own library of artists, songs and genres from every platform.'],
            'blog' => ['title' => 'Blog', 'summary' => 'Little posts about games, servers and whatever else.'],
            'links' => ['title' => 'Awesome links', 'summary' => 'Things I love and want to shout out, mine or not.'],
        ];
    }

    /**
     * @return list<array{name: string, online: bool}>
     */
    public function servers(): array
    {
        return [
            ['name' => 'web-01', 'online' => true],
            ['name' => 'homelab', 'online' => true],
            ['name' => 'game server', 'online' => true],
            ['name' => 'ds3 server', 'online' => false],
        ];
    }
}
