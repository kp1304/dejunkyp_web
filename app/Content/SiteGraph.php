<?php

namespace App\Content;

/**
 * Builds the whole-site graph: the PC in the middle, every site area
 * wired to it, each area's notes around it, plus [[links]] between notes.
 */
class SiteGraph
{
    public function __construct(private SiteContent $content, private Vault $vault) {}

    /**
     * @return array{
     *     nodes: list<array{id: string, label: string, kind: string, url: string, parent: ?string}>,
     *     edges: list<array{0: string, 1: string}>
     * }
     */
    public function build(): array
    {
        $nodes = [['id' => 'pc', 'label' => 'PC', 'kind' => 'pc', 'url' => route('canvas'), 'parent' => null]];
        $edges = [];

        foreach ($this->content->nodes() as $area => $node) {
            $nodes[] = ['id' => $area, 'label' => $node['title'], 'kind' => 'area', 'url' => $this->vault->areaUrl($area), 'parent' => null];
            $edges[] = ['pc', $area];

            foreach ($this->vault->notes($area) as $note) {
                if ($note->isIndex()) {
                    continue;
                }

                $id = "{$area}/{$note->slug}";
                $nodes[] = ['id' => $id, 'label' => $note->title, 'kind' => 'note', 'url' => $this->vault->noteUrl($area, $note->slug), 'parent' => $area];
                $edges[] = [$area, $id];
            }

            foreach ($this->vault->notes($area) as $note) {
                foreach ($note->links as $target) {
                    $from = $note->isIndex() ? $area : "{$area}/{$note->slug}";
                    $to = $target === $area ? $area : "{$area}/{$target}";

                    if ($from !== $to && ! in_array([$from, $to], $edges, true) && ! in_array([$to, $from], $edges, true)) {
                        $edges[] = [$from, $to];
                    }
                }
            }
        }

        return ['nodes' => $nodes, 'edges' => $edges];
    }

    public static function nodeId(Note $note): string
    {
        return $note->isIndex() ? $note->area : "{$note->area}/{$note->slug}";
    }
}
