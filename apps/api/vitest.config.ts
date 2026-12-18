import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC emits decorator metadata, which esbuild (vitest default) does not; Nest DI needs it.
export default defineConfig({
  plugins: [
    swc.vite({
      jsc: {
        parser: { syntax: 'typescript', decorators: true },
        transform: { legacyDecorator: true, decoratorMetadata: true },
        target: 'es2022',
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts', 'test/**/*.test.ts', 'prisma/**/*.test.ts'] },
});
