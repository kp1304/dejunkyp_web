import { defineConfig, loadEnv } from 'vite';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
    // The address other devices (and this PC) load dev assets from, e.g. a ZeroTier IP.
    const devHost = loadEnv(mode, process.cwd(), '').VITE_DEV_HOST || 'localhost';

    return {
        plugins: [
            laravel({
                input: ['resources/css/app.css', 'resources/js/app.js'],
                refresh: true,
                fonts: [
                    bunny('Shantell Sans', {
                        weights: [400, 700, 800],
                        fallbacks: ['Comic Sans MS', 'cursive'],
                        optimizedFallbacks: false,
                    }),
                    bunny('VT323', {
                        weights: [400],
                        fallbacks: ['monospace'],
                        optimizedFallbacks: false,
                    }),
                ],
            }),
            tailwindcss(),
        ],
        server: {
            host: '0.0.0.0',
            port: 5173,
            strictPort: true,
            hmr: { host: devHost },
            // Let pages served from that address load the dev scripts too (Vite only allows localhost by default).
            cors: { origin: new RegExp(`^https?://(localhost|127\\.0\\.0\\.1|${devHost.replaceAll('.', '\\.')})(:\\d+)?$`) },
            watch: {
                ignored: ['**/storage/framework/views/**'],
            },
        },
    };
});
