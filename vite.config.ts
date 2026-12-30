/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/typescript-vite-template
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import typescript from '@rollup/plugin-typescript'

import { resolve } from 'path'

import type { BuildOptions } from 'vite'

import { defineConfig } from 'vitest/config'

/*****************************************************************************************************************/

const modules = [
  'aberration',
  'apparent',
  'asterisms',
  'astrometry',
  'calendar',
  'common',
  'conjunction',
  'constants',
  'constellations',
  'constraints',
  'coordinates',
  'earth',
  'eclipse',
  'ecliptic',
  'epoch',
  'frames',
  'galactic',
  'gravity',
  'humanize',
  'iers',
  'maths',
  'moon',
  'night',
  'nutation',
  'observation',
  'observer',
  'occultation',
  'optics',
  'orbit',
  'parallax',
  'planets',
  'precession',
  'projection',
  'quality',
  'refraction',
  'seeing',
  'sgp4',
  'sun',
  'temporal',
  'time',
  'tle',
  'transit',
  'twilight',
  'utilities',
  'wcs'
] as const

/*****************************************************************************************************************/

const entrypoints = Object.assign(
  {
    index: resolve(import.meta.dirname, 'src/index.ts')
  },
  ...modules.map(module => {
    return {
      [module]: resolve(import.meta.dirname, `src/${module}.ts`)
    }
  })
) satisfies NonNullable<BuildOptions['rolldownOptions']>['input']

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
  plugins: [
    typescript({
      declaration: true,
      // N.B. The build is typed from its own tsconfig, which includes only the source. The root
      // tsconfig includes the specs also, so as to typecheck them, which widens the inferred root
      // of the program to the workspace, and emits the declarations to dist/src rather than to
      // dist, where every "types" entry of the package resolves them:
      tsconfig: resolve(import.meta.dirname, 'tsconfig.build.json')
    })
  ],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, '/src')
    }
  },
  build: {
    outDir: './dist',
    // N.B. The syntax of the package is held at ES2020, as the default target of vite is raised with
    // each major version, and would otherwise raise that required of the consumer, e.g., to ??=:
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
    lib: {
      // Could also be a dictionary or array of multiple entry points
      entry: entrypoints,
      name: '@observerly/astrometry'
    },
    rolldownOptions: {
      external: ['./playground/*.ts'],
      input: entrypoints,
      output: {
        preserveModules: false
      }
    },
    sourcemap: true
  }
})

/*****************************************************************************************************************/
