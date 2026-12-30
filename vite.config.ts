/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/typescript-vite-template
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { resolve } from 'path'

import { defineConfig } from 'vitest/config'

/*****************************************************************************************************************/

export default defineConfig({
  test: {
    globalSetup: './tests/setup.ts',
    passWithNoTests: true,
    setupFiles: ['./tests/setup.ts'],
    // Typecheck the specs alongside running them, such that the type-level assertions, e.g.,
    // expectTypeOf(), are enforced, and are not silently inert:
    typecheck: {
      enabled: true,
      include: ['tests/**/*.spec.ts']
    },
    watch: false
  },
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, '/src')
    }
  }
})

/*****************************************************************************************************************/
