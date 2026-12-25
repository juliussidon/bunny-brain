// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({ trailingSlash: 'always', redirects: { '/': '/en/games/bunny-brain/' } });
