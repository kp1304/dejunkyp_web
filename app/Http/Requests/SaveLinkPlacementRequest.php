<?php

namespace App\Http\Requests;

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
            'islands' => ['present', 'array', 'max:100'],
            'islands.*.x' => ['required', 'numeric', 'between:-20000,20000'],
            'islands.*.y' => ['required', 'numeric', 'between:-20000,20000'],
        ];
    }

    /**
     * Pins must name an island (a link category) that exists.
     *
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $islands = array_column(app(TreasureLinks::class)->categories(), 'slug');

                foreach (array_keys((array) $this->input('islands', [])) as $slug) {
                    if (! in_array($slug, $islands, true)) {
                        $validator->errors()->add("islands.{$slug}", "There is no island called {$slug}.");
                    }
                }
            },
        ];
    }
}
