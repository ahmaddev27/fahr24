import { register } from 'node:module';

// Registers the SWC loader for `node --import ./scripts/register.mjs src/main.ts`.
register('./ts-loader.mjs', import.meta.url);
