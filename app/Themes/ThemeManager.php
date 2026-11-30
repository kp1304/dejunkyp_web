<?php

namespace App\Themes;

use Illuminate\Contracts\View\Factory as ViewFactory;

/**
 * Knows which theme is active for the current request and which
 * Blade view a theme uses for a page. A theme that does not have its
 * own version of a view falls back to the default theme's view, so a
 * new theme can start small and override pieces one at a time.
 */
class ThemeManager
{
    private string $current;

    public function __construct(private ViewFactory $views)
    {
        $this->current = $this->defaultKey();
    }

    /**
     * @return array<string, array{name: string, description: string}>
     */
    public function all(): array
    {
        return config('themes.themes', []);
    }

    public function exists(?string $key): bool
    {
        return is_string($key) && array_key_exists($key, $this->all());
    }

    public function defaultKey(): string
    {
        return config('themes.default');
    }

    public function current(): string
    {
        return $this->current;
    }

    public function use(string $key): void
    {
        $this->current = $this->exists($key) ? $key : $this->defaultKey();
    }

    public function view(string $name): string
    {
        $themed = "themes.{$this->current}.{$name}";

        return $this->views->exists($themed) ? $themed : "themes.{$this->defaultKey()}.{$name}";
    }

    /**
     * @return array<string, mixed>
     */
    public function settings(): array
    {
        return $this->all()[$this->current] ?? $this->all()[$this->defaultKey()];
    }
}
