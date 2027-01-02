import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.mjs';

// The unit tests use the settings of the app's own build.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ['assets/js/**/*.{test,spec}.{js,jsx,mjs}', '*.{test,spec}.mjs'],
      environment: 'jsdom',
      setupFiles: './vitest.setup.mjs',
      restoreMocks: true,
      coverage: {
        include: ['assets/js/**/*.{js,jsx}'],
        exclude: ['**/*.stories.{js,jsx}'],
      },
    },
  })
);
