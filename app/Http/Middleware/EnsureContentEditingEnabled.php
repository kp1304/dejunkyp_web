<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Editing pages exist only where CONTENT_EDITING=true is set in .env (your
 * own machine). It is off by default, so a server never has them, whatever
 * its APP_ENV says.
 */
class EnsureContentEditingEnabled
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless(config('content.editing'), 404);

        return $next($request);
    }
}
