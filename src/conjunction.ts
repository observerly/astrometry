/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/conjunction
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { getAngularSeparation } from './astrometry'

import type {
  EquatorialCoordinate,
  GeographicCoordinate,
  HorizontalCoordinate,
  Interval
} from './common'

import {
  convertEclipticToEquatorial,
  convertEquatorialToHorizontal,
  convertHorizontalToEquatorial
} from './coordinates'

import { getLunarDistance, getLunarEquatorialCoordinate } from './moon'

import {
  getPlanetaryGeocentricEclipticCoordinate,
  getPlanetaryPositions,
  type Planet
} from './planets'

import { getCorrectionToEquatorialForPrecessionOfEquinoxes } from './precession'

import {
  convertRadiansToDegrees as degrees,
  getNormalizedAzimuthalDegree,
  convertDegreesToRadians as radians
} from './utilities'

/*****************************************************************************************************************/

type Target = { name: string } & HorizontalCoordinate & EquatorialCoordinate

/*****************************************************************************************************************/

export type Conjunction = {
  datetime: Date
  targets: [Target, Target]
  angularSeparation: number
  ra: number
  dec: number
}

/*****************************************************************************************************************/

const ANGULAR_SEPARATION_THRESHOLD = 3 // in degrees

/*****************************************************************************************************************/

/**
 *
 * getMidpointEquatorialCoordinate()
 *
 * Calculates the midpoint of two equatorial coordinates on the celestial sphere, by taking the
 * mean of the two coordinates as unit vectors, so as to correctly handle the wrap of right
 * ascension across the vernal equinox at 0h.
 *
 * @param A - The equatorial coordinate of the first target.
 * @param B - The equatorial coordinate of the second target.
 * @returns The equatorial coordinate of the midpoint between the two targets.
 *
 */
export function getMidpointEquatorialCoordinate(
  A: EquatorialCoordinate,
  B: EquatorialCoordinate
): EquatorialCoordinate {
  // Convert both coordinates to unit vectors, and sum them component-wise:
  const x =
    Math.cos(radians(A.dec)) * Math.cos(radians(A.ra)) +
    Math.cos(radians(B.dec)) * Math.cos(radians(B.ra))

  const y =
    Math.cos(radians(A.dec)) * Math.sin(radians(A.ra)) +
    Math.cos(radians(B.dec)) * Math.sin(radians(B.ra))

  const z = Math.sin(radians(A.dec)) + Math.sin(radians(B.dec))

  return {
    ra: getNormalizedAzimuthalDegree(degrees(Math.atan2(y, x))) % 360,
    dec: degrees(Math.atan2(z, Math.sqrt(x ** 2 + y ** 2)))
  }
}

/*****************************************************************************************************************/

/**
 *
 * isPlanetaryConjunction()
 *
 * Technically, a conjunction is when two celestial objects have the same right ascension or ecliptic longitude, however
 * in practice, it is when they are close together in the sky. This function tests for the latter.
 *
 * @param datetime - The date and time of the observation to test for conjunction.
 * @param observer - The geographic coordinate of the observer.
 * @param planets - The two planets to test for conjunction.
 * @param horizon - The minimum altitude of the planets above the horizon.
 * @param angularSeparationThreshold - The minimum angular separation of the planets.
 * @returns The conjunction of the two planets if they are in conjunction, otherwise false.
 *
 */
export function isPlanetaryConjunction(
  datetime: Date,
  observer: GeographicCoordinate,
  planets: [Planet, Planet],
  params: {
    horizon?: number // six degrees above the horizon
    angularSeparationThreshold?: number // three degrees of separation
  } = {
    horizon: 6,
    angularSeparationThreshold: ANGULAR_SEPARATION_THRESHOLD
  }
): Conjunction | false {
  const [from, to] = planets

  const { horizon = 6, angularSeparationThreshold = ANGULAR_SEPARATION_THRESHOLD } = params

  // Get the equatorial coordinates of the target planet:
  const here = convertEclipticToEquatorial(
    datetime,
    getPlanetaryGeocentricEclipticCoordinate(datetime, from)
  )

  // Get the equatorial coordinates of the target planet:
  const there = convertEclipticToEquatorial(
    datetime,
    getPlanetaryGeocentricEclipticCoordinate(datetime, to)
  )

  // Get the horizontal coordinates of the target planet:
  const hither = convertEquatorialToHorizontal(datetime, observer, here)

  // Get the horizontal coordinates of the target planet:
  const tither = convertEquatorialToHorizontal(datetime, observer, there)

  // If either here or there is below the horizon, return false:
  if (hither.alt < horizon || tither.alt < horizon) return false

  // Get the angular separation between the two planets:
  const separation = getAngularSeparation(
    {
      θ: hither.alt,
      φ: hither.az
    },
    {
      θ: tither.alt,
      φ: tither.az
    }
  )

  if (separation > angularSeparationThreshold) return false

  const targets = [
    {
      name: from.name,
      ...hither,
      ...here
    },
    {
      name: to.name,
      ...tither,
      ...there
    }
  ] satisfies [Target, Target]

  // Get the midpoint of the two targets on the celestial sphere:
  const { ra, dec } = getMidpointEquatorialCoordinate(here, there)

  return {
    datetime,
    targets,
    angularSeparation: separation,
    ra,
    dec
  }
}

/*****************************************************************************************************************/

/**
 *
 * isConjunction()
 *
 * Tests for a conjunction between two targets, where a conjunction is defined as an angular separation
 * of less than the threshold given, which is by default three degrees.
 *
 * The objects also have to be above the local observer's horizon, which is by default six degrees
 * to ensure good visibility.
 *
 * @param datetime - The date and time of the observation to test for conjunction.
 * @param targets - The two targets to test for conjunction.
 * @param params - The parameters for the conjunction test.
 * @returns The conjunction of the two targets if they are in conjunction, otherwise false.
 *
 */
export function isConjunction(
  datetime: Date,
  targets: [Target, Target],
  params: {
    horizon?: number // six degrees above the horizon
    angularSeparationThreshold?: number // three degrees of separation
  } = {
    horizon: 6,
    angularSeparationThreshold: ANGULAR_SEPARATION_THRESHOLD
  }
): Conjunction | false {
  const { horizon = 6, angularSeparationThreshold = ANGULAR_SEPARATION_THRESHOLD } = params

  const [hither, tither] = targets

  // If either here or there is below the horizon, return false:
  if (hither.alt < horizon || tither.alt < horizon) return false

  // Get the angular separation between the two planets:
  const separation = getAngularSeparation(
    {
      θ: hither.alt,
      φ: hither.az
    },
    {
      θ: tither.alt,
      φ: tither.az
    }
  )

  if (separation > angularSeparationThreshold) return false

  // Get the midpoint of the two targets on the celestial sphere:
  const { ra, dec } = getMidpointEquatorialCoordinate(hither, tither)

  return {
    datetime,
    targets,
    angularSeparation: separation,
    ra,
    dec
  }
}

/*****************************************************************************************************************/

/**
 * findPlanetaryConjunction
 *
 * Finds the next conjunction of two planets within a given time interval.
 *
 * @param startDate - The start date and time of the interval to search for conjunction.
 * @param endDate - The end date and time of the interval to search for conjunction.
 * @param observer - The geographic coordinate of the observer.
 * @param planets - The two planets to test for conjunction.
 * @param horizon - The minimum altitude of the planets above the horizon.
 * @param angularSeparationThreshold - The minimum angular separation of the planets.
 * @param stepMinutes - The step size in minutes for checking conjunction.
 * @throws An error if the step size is not finite, or is not greater than zero.
 * @returns The conjunction of the two planets if they are in conjunction, otherwise false.
 */
export function findPlanetaryConjunction(
  interval: Interval,
  observer: GeographicCoordinate,
  planets: [Planet, Planet],
  params: {
    horizon?: number // six degrees above the horizon
    angularSeparationThreshold?: number // three degrees of separation
    stepMinutes?: number // check every 1/3 hour
  } = {
    horizon: 6,
    angularSeparationThreshold: 3,
    stepMinutes: 20
  }
): Conjunction | false {
  /*eslint prefer-const: ["error", {"destructuring": "all"}]*/
  let { from, to } = interval

  const {
    horizon = 6,
    angularSeparationThreshold = ANGULAR_SEPARATION_THRESHOLD,
    stepMinutes = 20
  } = params

  // A step of zero (or less) would never advance through the interval, and would therefore
  // search for a conjunction indefinitely:
  if (!Number.isFinite(stepMinutes) || stepMinutes <= 0) {
    throw new Error('Invalid step: stepMinutes must be finite and greater than zero')
  }

  while (from <= to) {
    const conjunction = isPlanetaryConjunction(from, observer, planets, {
      horizon,
      angularSeparationThreshold
    })

    if (conjunction) {
      return conjunction
    }

    from = new Date(from.getTime() + stepMinutes * 60000)
  }

  return false
}

/*****************************************************************************************************************/

/**
 *
 * findConjunction()
 *
 * @param interval - The interval to search for the initial conjunction.
 * @param targets - The two targets to test for conjunction.
 * @param params - The parameters for the conjunction test.
 * @throws An error if the step size is not finite, or is not greater than zero.
 * @returns The conjunction of the two targets if they are in conjunction, otherwise false.
 */
export function findConjunction(
  interval: Interval,
  targets: [Target, Target],
  params: {
    horizon?: number // six degrees above the horizon
    angularSeparationThreshold?: number // three degrees of separation
    stepMinutes?: number // check every 1/3 hour
  } = {
    horizon: 6,
    angularSeparationThreshold: ANGULAR_SEPARATION_THRESHOLD,
    stepMinutes: 20
  }
): Conjunction | false {
  /*eslint prefer-const: ["error", {"destructuring": "all"}]*/
  let { from, to } = interval

  const {
    horizon = 6,
    angularSeparationThreshold = ANGULAR_SEPARATION_THRESHOLD,
    stepMinutes = 20
  } = params

  // A step of zero (or less) would never advance through the interval, and would therefore
  // search for a conjunction indefinitely:
  if (!Number.isFinite(stepMinutes) || stepMinutes <= 0) {
    throw new Error('Invalid step: stepMinutes must be finite and greater than zero')
  }

  while (from <= to) {
    const conjunction = isConjunction(from, targets, {
      horizon,
      angularSeparationThreshold
    })

    if (conjunction) {
      return conjunction
    }

    from = new Date(from.getTime() + stepMinutes * 60000)
  }

  return false
}

/*****************************************************************************************************************/

/**
 * findPlanetaryConjunctions
 *
 * Finds all conjunctions of the planets within a given time interval, returning only those that are in
 * conjunction with each other (as determined by the angular separation threshold).
 *
 * @param interval - The interval to search for the initial conjunction.
 * @param observer - The geographic coordinate of the observer.
 * @param horizon - The minimum altitude of the planets above the horizon.
 * @param angularSeparationThreshold - The minimum angular separation for conjunction.
 * @param stepMinutes - The step size in minutes for checking conjunction.
 * @throws An error if the step size is not finite, or is not greater than zero.
 * @returns An array of conjunctions found.
 *
 */
export function findPlanetaryConjunctions(
  interval: Interval,
  observer: GeographicCoordinate,
  params: {
    horizon?: number // six degrees above the horizon
    angularSeparationThreshold?: number // three degrees of separation
    stepMinutes?: number // check every 1/3 hour
  } = {
    horizon: 6,
    angularSeparationThreshold: ANGULAR_SEPARATION_THRESHOLD,
    stepMinutes: 20
  }
): Map<string, Conjunction> {
  // A conjunction is a close apparent approach of two celestial objects in the sky.
  const conjunctions = new Map<string, Conjunction>()

  /*eslint prefer-const: ["error", {"destructuring": "all"}]*/
  let { from, to } = interval

  const {
    horizon = 6,
    angularSeparationThreshold = ANGULAR_SEPARATION_THRESHOLD,
    stepMinutes = 20
  } = params

  // A step of zero (or less) would never advance through the interval, and would therefore
  // search for a conjunction indefinitely:
  if (!Number.isFinite(stepMinutes) || stepMinutes <= 0) {
    throw new Error('Invalid step: stepMinutes must be finite and greater than zero')
  }

  while (from <= to) {
    // Collate the positions of all planets other than Earth and those below the horizon in the sky:
    // N.B. They may be in conjunction, but they won't be visible to our local observer if they are
    // below the horizon.
    const positions = getPlanetaryPositions(from, observer)

    // Loop over all pairs of planets and check for conjunctions:
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        // If either of the planets is below the horizon, skip this pair:
        if (positions[i].alt < horizon || positions[j].alt < horizon) continue

        // Get the positions of the two planets:
        const alterior = positions[i]
        const ulterior = positions[j]

        // Create a unique key for the conjunction between the two planets, sorted by name:
        const key = [alterior.name, ulterior.name].sort().join('-')

        // Check for a conjunction between the two planets by comparing their angular separation:
        const separation = getAngularSeparation(
          {
            θ: positions[i].alt,
            φ: positions[i].az
          },
          {
            θ: positions[j].alt,
            φ: positions[j].az
          }
        )

        // Update the conjunction if the angular separation is less than the threshold,
        // and the conjunction is the closest one found so far:
        if (
          separation <= angularSeparationThreshold &&
          // biome-ignore lint/style/noNonNullAssertion: This is a false positive. The conjunctions map is initialized above.
          (!conjunctions.has(key) || conjunctions.get(key)!.angularSeparation > separation)
        ) {
          // Get the midpoint of the two planets on the celestial sphere:
          const { ra, dec } = getMidpointEquatorialCoordinate(alterior, ulterior)

          const conjunction: Conjunction = {
            datetime: from,
            targets: [alterior, ulterior],
            angularSeparation: separation,
            ra,
            dec
          }

          conjunctions.set(key, conjunction)
        }
      }
    }

    // Increment the from date by the step size:
    from = new Date(from.getTime() + stepMinutes * 60000)
  }

  return conjunctions
}

/*****************************************************************************************************************/

// The equatorial coordinate, of the standard epoch, of Spica, α Virginis, which lies ~2° south of
// the ecliptic, and which the Moon and the planets therefore pass close to:
const SPICA: EquatorialCoordinate = { ra: 201.298, dec: -11.1613 }

/*****************************************************************************************************************/

// The equatorial coordinate, of the standard epoch, of Regulus, α Leonis, which lies ~0.5° north of
// the ecliptic, and which the Moon and the planets therefore pass close to:
const REGULUS: EquatorialCoordinate = { ra: 152.093, dec: 11.9672 }

/*****************************************************************************************************************/

// The equatorial coordinate, of the standard epoch, of Aldebaran, α Tauri, which lies ~5.5° south of
// the ecliptic, and which the Moon and the planets therefore pass close to:
const ALDEBARAN: EquatorialCoordinate = { ra: 68.9802, dec: 16.5093 }

/*****************************************************************************************************************/

// The equatorial coordinate, of the standard epoch, of Antares, α Scorpii, which lies ~4.6° south of
// the ecliptic, and which the Moon and the planets therefore pass close to:
const ANTARES: EquatorialCoordinate = { ra: 247.3519, dec: -26.432 }

/*****************************************************************************************************************/

// The equatorial coordinate, of the standard epoch, of Pollux, β Geminorum, which lies ~6.7° north of
// the ecliptic, and which the Moon and the planets therefore pass close to:
const POLLUX: EquatorialCoordinate = { ra: 116.329, dec: 28.0262 }

/*****************************************************************************************************************/

// The equatorial coordinate, of the standard epoch, of the Pleiades, which lie ~4.1° north of the
// ecliptic, and which the Moon and the planets therefore pass close to. The Pleiades are a cluster
// ~2° wide, and so the coordinate is that of Alcyone, η Tauri, the brightest star of the cluster:
const PLEIADES: EquatorialCoordinate = { ra: 56.8712, dec: 24.1051 }

/*****************************************************************************************************************/

/**
 * findConjunctions
 *
 * Finds all conjunctions of the planets, the Moon, Spica, Regulus, Aldebaran, Antares, Pollux and the
 * Pleiades within a given time interval, returning only those that are in conjunction with each other
 * (as determined by the angular separation threshold).
 *
 * N.B. The Moon is corrected for its diurnal parallax, e.g., both its horizontal and its equatorial
 * coordinate are of its place as seen by the observer, and not as seen from the centre of the Earth.
 *
 * @param interval - The interval to search for the initial conjunction.
 * @param observer - The geographic coordinate of the observer.
 * @param horizon - The minimum altitude of the targets above the horizon.
 * @param angularSeparationThreshold - The minimum angular separation for conjunction.
 * @param stepMinutes - The step size in minutes for checking conjunction.
 * @throws An error if the step size is not finite, or is not greater than zero.
 * @returns The closest conjunction found for each pair of targets, keyed by their names.
 *
 */
export function findConjunctions(
  interval: Interval,
  observer: GeographicCoordinate,
  params: {
    horizon?: number // six degrees above the horizon
    angularSeparationThreshold?: number // three degrees of separation
    stepMinutes?: number // check every 1/3 hour
  } = {
    horizon: 6,
    angularSeparationThreshold: ANGULAR_SEPARATION_THRESHOLD,
    stepMinutes: 20
  }
): Map<string, Conjunction> {
  // A conjunction is a close apparent approach of two celestial objects in the sky.
  const conjunctions = new Map<string, Conjunction>()

  // The start of the interval is carried forward by the step as it is traversed, while the end of
  // it is not, and so the two are taken separately:
  let from = interval.from

  const to = interval.to

  const {
    horizon = 6,
    angularSeparationThreshold = ANGULAR_SEPARATION_THRESHOLD,
    stepMinutes = 20
  } = params

  // A step of zero (or less) would never advance through the interval, and would therefore
  // search for a conjunction indefinitely:
  if (!Number.isFinite(stepMinutes) || stepMinutes <= 0) {
    throw new Error('Invalid step: stepMinutes must be finite and greater than zero')
  }

  while (from <= to) {
    // The Moon is near enough to the Earth that parallax moves it by up to ~1° for an observer on the
    // surface, and so it is resolved for the observer by giving its distance (in SI metres):
    const moon = convertEquatorialToHorizontal(from, observer, {
      ...getLunarEquatorialCoordinate(from),
      distance: getLunarDistance(from)
    })

    // The coordinates of the stars are of the standard epoch, and so they are precessed to the
    // epoch of the observation: the equinox carries them by ~22 arcminutes over the quarter
    // century from J2000, which is an appreciable fraction of the separation a conjunction is
    // resolved at:
    const stars = (
      [
        ['Spica', SPICA],
        ['Regulus', REGULUS],
        ['Aldebaran', ALDEBARAN],
        ['Antares', ANTARES],
        ['Pollux', POLLUX],
        ['Pleiades', PLEIADES]
      ] as const
    ).map(([name, star]) => {
      const precession = getCorrectionToEquatorialForPrecessionOfEquinoxes(from, star)

      const target = { ra: star.ra + precession.ra, dec: star.dec + precession.dec }

      return { name, ...target, ...convertEquatorialToHorizontal(from, observer, target) }
    })

    // Collate the positions of all planets other than Earth, of the Moon, and of the stars. They
    // may be in conjunction, but they won't be visible to our local observer if they are below
    // the horizon, which isConjunction() rejects below:
    const positions: Target[] = [
      ...getPlanetaryPositions(from, observer),
      {
        name: 'Moon',
        ...moon,
        // The equatorial coordinate is of the place the observer sees too, as the midpoint of a pair
        // is taken from it:
        ...convertHorizontalToEquatorial(from, observer, moon)
      },
      ...stars
    ]

    // Loop over all pairs of targets and check for conjunctions:
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const alterior = positions[i]

        const ulterior = positions[j]

        // Create a unique key for the conjunction between the two targets, sorted by name:
        const key = [alterior.name, ulterior.name].sort().join('-')

        const conjunction = isConjunction(from, [alterior, ulterior], {
          horizon,
          angularSeparationThreshold
        })

        // The closest approach of the pair resolved so far, if the pair has been in conjunction
        // at an earlier step of the interval:
        const closest = conjunctions.get(key)

        // Update the conjunction where it is the closest approach of the pair found so far:
        if (
          conjunction &&
          (!closest || closest.angularSeparation > conjunction.angularSeparation)
        ) {
          conjunctions.set(key, conjunction)
        }
      }
    }

    // Increment the from date by the step size:
    from = new Date(from.getTime() + stepMinutes * 60000)
  }

  return conjunctions
}

/*****************************************************************************************************************/
