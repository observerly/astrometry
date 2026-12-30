/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/asterisms
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import type { FeatureCollection, GeoJsonProperties, Geometry, Position } from 'geojson'

/*****************************************************************************************************************/

export type AsterismName =
  | "Cassiopeia's W"
  | 'False Cross'
  | 'Great Diamond'
  | 'Great Square of Pegasus'
  | 'Keystone'
  | 'Northern Cross'
  | "Orion's Belt"
  | 'Plough'
  | 'Sickle'
  | 'Southern Pointers'
  | 'Spring Triangle'
  | 'Summer Triangle'
  | 'Teapot'
  | 'Winter Hexagon'
  | 'Winter Triangle'

/*****************************************************************************************************************/

/**
 *
 * Asterism
 *
 * Represents a well known pattern of stars that is not one of the 88 official IAU constellations,
 * e.g., the Plough within Ursa Major, or the Summer Triangle across Lyra, Cygnus and Aquila.
 *
 */
export interface Asterism {
  /**
   *
   *
   * The common name of the asterism.
   *
   */
  name: AsterismName
  /**
   *
   * The feature of the asterism, represented as a GeoJSON FeatureCollection of one MultiLineString.
   *
   * Each line is a chain of [ra, dec] positions of stars (in degrees), with the right ascension in
   * the range [0, 360), where a closed figure repeats its first position at the end.
   *
   * N.B. The lines are not interpolated between the stars.
   *
   */
  feature: FeatureCollection<Geometry, GeoJsonProperties>
}

/*****************************************************************************************************************/

// Vega, as given by the figure of Lyra:
const vega: Position = [279.234735, 38.783689]

/*****************************************************************************************************************/

// Deneb, as given by the figure of Cygnus:
const deneb: Position = [310.35798, 45.280339]

/*****************************************************************************************************************/

// Sadr, as given by the figure of Cygnus:
const sadr: Position = [305.557091, 40.256679]

/*****************************************************************************************************************/

// Albireo, as given by the figure of Cygnus:
const albireo: Position = [292.680351, 27.959692]

/*****************************************************************************************************************/

// δ Cygni, as given by the figure of Cygnus:
const deltaCygni: Position = [296.243658, 45.13081]

/*****************************************************************************************************************/

// ε Cygni, as given by the figure of Cygnus:
const epsilonCygni: Position = [311.552843, 33.970257]

/*****************************************************************************************************************/

// Altair, as given by the figure of Aquila:
const altair: Position = [297.695827, 8.868321]

/*****************************************************************************************************************/

// Sirius, as given by the figure of Canis Major:
const sirius: Position = [101.287155, -16.716116]

/*****************************************************************************************************************/

// Procyon, as given by the figure of Canis Minor:
const procyon: Position = [114.825493, 5.224993]

/*****************************************************************************************************************/

// Betelgeuse, as given by the figure of Orion:
const betelgeuse: Position = [88.792939, 7.407064]

/*****************************************************************************************************************/

// Rigel, as given by the figure of Orion:
const rigel: Position = [78.634467, -8.201638]

/*****************************************************************************************************************/

// Alnitak, as given by the figure of Orion:
const alnitak: Position = [85.189694, -1.942574]

/*****************************************************************************************************************/

// Alnilam, as given by the figure of Orion:
const alnilam: Position = [84.053389, -1.201919]

/*****************************************************************************************************************/

// Mintaka, as given by the figure of Orion:
const mintaka: Position = [83.001667, -0.299095]

/*****************************************************************************************************************/

// Aldebaran, as given by the figure of Taurus:
const aldebaran: Position = [68.980163, 16.509302]

/*****************************************************************************************************************/

// Capella, as given by the figure of Auriga:
const capella: Position = [79.172328, 45.997991]

/*****************************************************************************************************************/

// Pollux, as given by the figure of Gemini:
const pollux: Position = [116.328958, 28.026199]

/*****************************************************************************************************************/

// Markab, as given by the figure of Pegasus:
const markab: Position = [346.190223, 15.205267]

/*****************************************************************************************************************/

// Scheat, as given by the figure of Pegasus:
const scheat: Position = [345.943572, 28.082785]

/*****************************************************************************************************************/

// Algenib, as given by the figure of Pegasus:
const algenib: Position = [3.308963, 15.183594]

/*****************************************************************************************************************/

// Alpheratz, as given by the figures of Andromeda and Pegasus:
const alpheratz: Position = [2.096916, 29.090431]

/*****************************************************************************************************************/

// Alkaid, as given by the figure of Ursa Major:
const alkaid: Position = [206.885157, 49.313267]

/*****************************************************************************************************************/

// Mizar, as given by the figure of Ursa Major:
const mizar: Position = [200.981429, 54.925362]

/*****************************************************************************************************************/

// Alioth, as given by the figure of Ursa Major:
const alioth: Position = [193.50729, 55.959823]

/*****************************************************************************************************************/

// Megrez, as given by the figure of Ursa Major:
const megrez: Position = [183.856503, 57.032615]

/*****************************************************************************************************************/

// Phecda, as given by the figure of Ursa Major:
const phecda: Position = [178.457679, 53.694758]

/*****************************************************************************************************************/

// Merak, as given by the figure of Ursa Major:
const merak: Position = [165.460319, 56.382426]

/*****************************************************************************************************************/

// Dubhe, as given by the figure of Ursa Major:
const dubhe: Position = [165.931965, 61.751035]

/*****************************************************************************************************************/

// Arcturus, as given by the figure of Boötes:
const arcturus: Position = [213.9153, 19.182409]

/*****************************************************************************************************************/

// Spica, as given by the figure of Virgo:
const spica: Position = [201.298247, -11.161319]

/*****************************************************************************************************************/

// Cor Caroli, as given by the figure of Canes Venatici:
const corCaroli: Position = [194.006943, 38.318376]

/*****************************************************************************************************************/

// Denebola, as given by the figure of Leo:
const denebola: Position = [177.26491, 14.572058]

/*****************************************************************************************************************/

// Regulus, as given by the figure of Leo:
const regulus: Position = [152.092962, 11.967209]

/*****************************************************************************************************************/

// η Leonis, as given by the figure of Leo:
const etaLeonis: Position = [151.833125, 16.762667]

/*****************************************************************************************************************/

// Algieba, as given by the figure of Leo:
const algieba: Position = [154.993144, 19.841489]

/*****************************************************************************************************************/

// ζ Leonis, as given by the figure of Leo:
const zetaLeonis: Position = [154.172567, 23.417312]

/*****************************************************************************************************************/

// μ Leonis, as given by the figure of Leo:
const muLeonis: Position = [148.190903, 26.006953]

/*****************************************************************************************************************/

// ε Leonis, as given by the figure of Leo:
const epsilonLeonis: Position = [146.462917, 23.774278]

/*****************************************************************************************************************/

// Caph, as given by the figure of Cassiopeia:
const caph: Position = [2.294522, 59.149781]

/*****************************************************************************************************************/

// Schedar, as given by the figure of Cassiopeia:
const schedar: Position = [10.126838, 56.537331]

/*****************************************************************************************************************/

// γ Cassiopeiae, as given by the figure of Cassiopeia:
const gammaCassiopeiae: Position = [14.177083, 60.71675]

/*****************************************************************************************************************/

// Ruchbah, as given by the figure of Cassiopeia:
const ruchbah: Position = [21.453964, 60.235284]

/*****************************************************************************************************************/

// Segin, as given by the figure of Cassiopeia:
const segin: Position = [28.598857, 63.670101]

/*****************************************************************************************************************/

// π Herculis, as given by the figure of Hercules:
const piHerculis: Position = [258.761875, 36.809167]

/*****************************************************************************************************************/

// η Herculis, as given by the figure of Hercules:
const etaHerculis: Position = [250.723917, 38.922472]

/*****************************************************************************************************************/

// ζ Herculis, as given by the figure of Hercules:
const zetaHerculis: Position = [250.322833, 31.601889]

/*****************************************************************************************************************/

// ε Herculis, as given by the figure of Hercules:
const epsilonHerculis: Position = [255.072542, 30.926333]

/*****************************************************************************************************************/

// Alnasl, as given by the figure of Sagittarius:
const alnasl: Position = [271.452025, -30.4241]

/*****************************************************************************************************************/

// Kaus Media, as given by the figure of Sagittarius:
const kausMedia: Position = [275.248508, -29.828104]

/*****************************************************************************************************************/

// Kaus Australis, as given by the figure of Sagittarius:
const kausAustralis: Position = [276.042993, -34.384616]

/*****************************************************************************************************************/

// Kaus Borealis, as given by the figure of Sagittarius:
const kausBorealis: Position = [276.992668, -25.421701]

/*****************************************************************************************************************/

// φ Sagittarii, as given by the figure of Sagittarius:
const phiSagittarii: Position = [281.413958, -26.990778]

/*****************************************************************************************************************/

// Nunki, as given by the figure of Sagittarius:
const nunki: Position = [283.81636, -26.296724]

/*****************************************************************************************************************/

// τ Sagittarii, as given by the figure of Sagittarius:
const tauSagittarii: Position = [286.735167, -27.669806]

/*****************************************************************************************************************/

// Ascella, as given by the figure of Sagittarius:
const ascella: Position = [285.653043, -29.880063]

/*****************************************************************************************************************/

// δ Velorum, as given by the figure of Vela:
const deltaVelorum: Position = [131.175944, -54.708819]

/*****************************************************************************************************************/

// κ Velorum, as given by the figure of Vela:
const kappaVelorum: Position = [140.528407, -55.010667]

/*****************************************************************************************************************/

// ι Carinae, as given by the figure of Carina:
const iotaCarinae: Position = [139.272529, -59.275232]

/*****************************************************************************************************************/

// ε Carinae, as given by the figure of Carina:
const epsilonCarinae: Position = [125.62848, -59.509484]

/*****************************************************************************************************************/

// Rigil Kentaurus, as given by the figure of Centaurus:
const rigilKentaurus: Position = [219.902066, -60.833975]

/*****************************************************************************************************************/

// Hadar, as given by the figure of Centaurus:
const hadar: Position = [210.955856, -60.373035]

/*****************************************************************************************************************/

// Create the feature of an asterism, which has no boundary, from the lines of its figure:
const createAsterismAsGeoJSON = (
  name: AsterismName,
  lines: Position[][]
): FeatureCollection<Geometry, GeoJsonProperties> => {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          name
        },
        geometry: {
          type: 'MultiLineString',
          coordinates: lines
        }
      }
    ]
  }
}

/*****************************************************************************************************************/

export const asterisms: Map<AsterismName, Asterism> = new Map<AsterismName, Asterism>([
  [
    "Cassiopeia's W",
    {
      name: "Cassiopeia's W",
      feature: createAsterismAsGeoJSON("Cassiopeia's W", [
        [caph, schedar, gammaCassiopeiae, ruchbah, segin]
      ])
    }
  ],
  [
    'False Cross',
    {
      name: 'False Cross',
      feature: createAsterismAsGeoJSON('False Cross', [
        [deltaVelorum, iotaCarinae],
        [kappaVelorum, epsilonCarinae]
      ])
    }
  ],
  [
    'Great Diamond',
    {
      name: 'Great Diamond',
      feature: createAsterismAsGeoJSON('Great Diamond', [
        [corCaroli, denebola, spica, arcturus, corCaroli]
      ])
    }
  ],
  [
    'Great Square of Pegasus',
    {
      name: 'Great Square of Pegasus',
      feature: createAsterismAsGeoJSON('Great Square of Pegasus', [
        [markab, scheat, alpheratz, algenib, markab]
      ])
    }
  ],
  [
    'Keystone',
    {
      name: 'Keystone',
      feature: createAsterismAsGeoJSON('Keystone', [
        [piHerculis, etaHerculis, zetaHerculis, epsilonHerculis, piHerculis]
      ])
    }
  ],
  [
    'Northern Cross',
    {
      name: 'Northern Cross',
      feature: createAsterismAsGeoJSON('Northern Cross', [
        [deneb, sadr, albireo],
        [deltaCygni, sadr, epsilonCygni]
      ])
    }
  ],
  [
    "Orion's Belt",
    {
      name: "Orion's Belt",
      feature: createAsterismAsGeoJSON("Orion's Belt", [[alnitak, alnilam, mintaka]])
    }
  ],
  [
    'Plough',
    {
      name: 'Plough',
      feature: createAsterismAsGeoJSON('Plough', [
        [alkaid, mizar, alioth, megrez, phecda, merak, dubhe, megrez]
      ])
    }
  ],
  [
    'Sickle',
    {
      name: 'Sickle',
      feature: createAsterismAsGeoJSON('Sickle', [
        [regulus, etaLeonis, algieba, zetaLeonis, muLeonis, epsilonLeonis]
      ])
    }
  ],
  [
    'Southern Pointers',
    {
      name: 'Southern Pointers',
      feature: createAsterismAsGeoJSON('Southern Pointers', [[rigilKentaurus, hadar]])
    }
  ],
  // N.B. The Spring Triangle is given in the form that ends on Denebola, and not on Regulus:
  [
    'Spring Triangle',
    {
      name: 'Spring Triangle',
      feature: createAsterismAsGeoJSON('Spring Triangle', [[arcturus, spica, denebola, arcturus]])
    }
  ],
  [
    'Summer Triangle',
    {
      name: 'Summer Triangle',
      feature: createAsterismAsGeoJSON('Summer Triangle', [[vega, deneb, altair, vega]])
    }
  ],
  // The closed body, the spout and the handle of the Teapot, respectively:
  [
    'Teapot',
    {
      name: 'Teapot',
      feature: createAsterismAsGeoJSON('Teapot', [
        [kausMedia, kausBorealis, phiSagittarii, ascella, kausAustralis, kausMedia],
        [kausMedia, alnasl, kausAustralis],
        [phiSagittarii, nunki, tauSagittarii, ascella]
      ])
    }
  ],
  [
    'Winter Hexagon',
    {
      name: 'Winter Hexagon',
      feature: createAsterismAsGeoJSON('Winter Hexagon', [
        [sirius, rigel, aldebaran, capella, pollux, procyon, sirius]
      ])
    }
  ],
  [
    'Winter Triangle',
    {
      name: 'Winter Triangle',
      feature: createAsterismAsGeoJSON('Winter Triangle', [[sirius, betelgeuse, procyon, sirius]])
    }
  ]
])

/*****************************************************************************************************************/
