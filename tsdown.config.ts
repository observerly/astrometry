/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/typescript-vite-template
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { defineConfig } from 'tsdown'

/*****************************************************************************************************************/

// The modules of the package, where each is a subpath of the package, e.g., "./aberration":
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

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    ...Object.fromEntries(modules.map(module => [module, `src/${module}.ts`]))
  },
  format: ['esm', 'cjs'],
  platform: 'neutral',
  // N.B. The syntax of the package is held at ES2020, so as not to raise that required of the
  // consumer, e.g., to ??=:
  target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
  tsconfig: 'tsconfig.build.json',
  dts: true,
  sourcemap: true,
  // The documentation is published with the declarations, and so is not repeated in the source. N.B.
  // The annotations are kept, e.g., #__PURE__, as the bundler of the consumer shakes the tree by them:
  outputOptions: {
    comments: { annotation: true, jsdoc: false, legal: false }
  },
  // Writes the "exports" of package.json from the modules above, and only those:
  exports: {
    customExports: ({ './package.json': _, ...exports }) => exports
  },
  // Fail the build where a consumer could not resolve the package, or its types, e.g., from CommonJS,
  // or with the module resolution of Node:
  publint: { strict: true },
  attw: { profile: 'node16', level: 'error' }
})

/*****************************************************************************************************************/
