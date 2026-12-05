<?php

namespace App\Http\Requests;

use App\Content\TreasureLink;
use App\Content\TreasureLinks;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;

class SaveLinkPlacementRequest extends FormRequest
{
    /**
     * Only reachable where editing is on (EnsureContentEditingEnabled), so anyone there may save.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'treasures' => ['present', 'array', 'max:100'],
            'treasures.*.x' => ['required', 'numeric', 'between:-20000,20000'],
            'treasures.*.y' => ['required', 'numeric', 'between:-20000,20000'],
            'stops' => ['present', 'array', 'max:2000'],
            'stops.*.x' => ['required', 'numeric', 'between:-20000,20000'],
            'stops.*.y' => ['required', 'numeric', 'between:-20000,20000'],
        ];
    }

    /**
     * Pins must name a treasure or link that exists.
     *
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $categories = app(TreasureLinks::class)->categories();
                $treasures = array_column($categories, 'slug');
                $stops = collect($categories)->flatMap(fn (array $category) => $category['links'])->map(fn (TreasureLink $link) => $link->slug)->all();

                foreach (array_keys((array) $this->input('treasures', [])) as $slug) {
                    if (! in_array($slug, $treasures, true)) {
                        $validator->errors()->add("treasures.{$slug}", "There is no treasure called {$slug}.");
                    }
                }

                foreach (array_keys((array) $this->input('stops', [])) as $slug) {
                    if (! in_array($slug, $stops, true)) {
                        $validator->errors()->add("stops.{$slug}", "There is no link called {$slug}.");
                    }
                }
            },
        ];
    }
}
