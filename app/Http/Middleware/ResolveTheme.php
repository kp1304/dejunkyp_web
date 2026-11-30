<?php

namespace App\Http\Middleware;

use App\Themes\ThemeManager;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\View;
use Symfony\Component\HttpFoundation\Response;

/**
 * Picks the theme for this request: a valid ?theme= wins and is
 * remembered in a cookie, then the remembered theme, then the default.
 */
class ResolveTheme
{
    public function __construct(private ThemeManager $themes) {}

    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $cookieName = config('themes.cookie');
        $requested = $request->query('theme');

        if ($this->themes->exists($requested)) {
            $this->themes->use($requested);
            Cookie::queue($cookieName, $requested, 60 * 24 * 365);
        } elseif ($this->themes->exists($request->cookie($cookieName))) {
            $this->themes->use($request->cookie($cookieName));
        }

        View::share('theme', $this->themes);

        return $next($request);
    }
}
