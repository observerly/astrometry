/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/eclipse
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import type {
  EquatorialCoordinate,
  GeographicCoordinate,
  HorizontalCoordinate,
  Interval
} from './common'

import { J2000 } from './constants'

import { convertEquatorialToHorizontal } from './coordinates'

import { getCoefficientOfEccentricity } from './earth'

import { getJulianDate, getNumberOfCenturiesSinceJ2000, getTerrestrialTime } from './epoch'

import {
  getLunarCorrectedEclipticLongitudeOfTheAscendingNode,
  getLunarEquatorialCoordinate,
  getLunarTrueEclipticLongitude
} from './moon'

import { convertJulianDateToUTC } from './temporal'

import { convertDegreesToRadians as radians } from './utilities'

/*****************************************************************************************************************/

/**
 * The different types of lunar and solar eclipses.
 *
 * @readonly
 * @enum {string}
 *
 */
export enum EclipseType {
  /**
   *
   * @member {string} Penumbral
   *
   * A lunar eclipse in which only the Earth's penumbra falls on the Moon.
   *
   */
  Penumbral = 'penumbral',
  /**
   *
   * @member {string} Partial
   *
   * A partial lunar/solar eclipse.
   *
   */
  Partial = 'partial',
  /**
   *
   * @member {string} Annular
   *
   * A solar eclipse in which the entire Moon is visible against the Sun,
   * but the Sun appears as a ring around the Moon.
   *
   * N.B. Never used for a lunar eclipse.
   *
   */
  Annular = 'annular',
  /**
   *
   * @member {string} Total
   *
   * A total lunar/solar eclipse.
   *
   */
  Total = 'total',
  /**
   *
   * @member {string} AnnularTotal
   *
   *
   * N.B. Never used for a lunar eclipse.
   *
   */
  AnnularTotal = 'annular-total'
}

/*****************************************************************************************************************/

/**
 *
 * A representation of a lunar or solar eclipse.
 *
 */
export type Eclipse = {
  /**
   *
   * @member {enum} EclipseType
   *
   * The type of the eclipse, e.g., "total", "annular", "partial", or "penumbral".
   *
   */
  type: EclipseType
  /**
   *
   *
   * @member {Interval} interval
   *
   * When the eclipse begins and ends for a particular observer.
   *
   */
  interval?: Interval
  /**
   *
   * @member {Date} maximum
   *
   * When the maximum of the eclipse occurs.
   *
   */
  maximum: Date
  /**
   *
   * @member {number} magnitude
   *
   * The magnitude of the eclipse (the fraction of the Sun's diameter obscured by the Moon, or vice versa).
   *
   */
  magnitude?: number
  /**
   *
   *
   * There exists a line of central eclipse on the Earth's surface, and for
   * observers on this line, the center of the Moon's shadow will pass directly
   * over the center of the Sun. This is known as a central eclipse.
   *
   */
  isCentral: boolean
} & HorizontalCoordinate

/*****************************************************************************************************************/

// Snap returns k at specified quarter q nearest year y.
function snap(datetime: Date, q: number): number {
  // Get the decimal year to some precision:
  const y = datetime.getUTCFullYear() + datetime.getUTCMonth() / 12 + datetime.getUTCDate() / 365.25
  // Get the number of new moons since the standard epoch J, at the mean number of lunations in a Gregorian year,
  // e.g., ~12.368277. The 12.3685 of Meeus gains a lunation on it every ~4,500 years:
  const k = (y - 2000) * (365.2425 / 29.530588861)
  // Snap it to either a new Moon or a full Moon:
  return Math.floor(k - q + 0.5) + q
}

/*****************************************************************************************************************/

/**
 *
 * getLunarEclipse()
 *
 * N.B. The JD of the eclipse is the Julian Ephemeris Day of Meeus, which is referred to Terrestrial
 * Time (TT), and so it differs from the Julian date of its maximum in UTC by TT − UTC, e.g., 69.184
 * seconds since 2017.
 *
 * @param datetime - The date and time to calculate the lunar eclipse for.
 * @param observer - The geographic coordinates of the observer.
 * @returns - The lunar eclipse at the given date and time for the observer.
 */
export function getLunarEclipse(
  datetime: Date,
  observer: GeographicCoordinate
):
  | (Eclipse &
      EquatorialCoordinate & {
        k: number
        JD: number
        F: number
        Ω: number
        γ: number
        u: number
        ρ: number
        σ: number
      })
  | false {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date:
  const tt = getTerrestrialTime(datetime)

  // Get the difference in fractional Julian centuries between the target
  // date and J2000.0
  const T = getNumberOfCenturiesSinceJ2000(tt)

  // k represents the number of new moons since the standard epoch J2000:
  const k = snap(datetime, 0.5)

  // Get the Julian Date of the last new moon:
  const JDE =
    2451550.09766 +
    29.530588861 * k +
    0.00015437 * T ** 2 -
    0.00000015 * T ** 3 +
    0.00000000073 * T ** 4

  // Obtain the Moon's argument of latitude (in degrees):
  let F =
    (160.7108 +
      390.67050284 * k -
      0.0016118 * T ** 2 -
      0.00000227 * T ** 3 +
      0.000000011 * T ** 4) %
    360

  if (F < 0) {
    F += 360
  }

  // There is no eclipse if the absolute value of the sine of the Moon's
  // argument of latitude is greater than 0.36:
  if (Math.abs(Math.sin(radians(F))) > 0.36) return false

  // Get the ecliptic longitude of the ascending node of the mode (in degrees):
  const Ω = (124.7746 - 1.56375588 * k + 0.0020672 * T ** 2 + 0.00000215 * T ** 3) % 360

  const F1 = F - 0.02665 * Math.sin(radians(Ω))

  const A1 = 299.77 + 0.107408 * k - 0.009173 * T ** 2

  // Get the coefficient of eccentricity of the Earth's orbit (dimensionless):
  const E = getCoefficientOfEccentricity(datetime)

  // Get the solar mean anomaly (in degrees):
  const Ms = (2.5534 + 29.1053567 * k - 0.0000014 * T ** 2 - 0.00000011 * T ** 3) % 360

  // Get the lunar mean anomaly (in degrees):
  const Ml =
    (201.5643 +
      385.81693528 * k +
      0.0107582 * T ** 2 +
      0.00001238 * T ** 3 -
      0.000000058 * T ** 4) %
    360

  const corr =
    -0.4065 * Math.sin(radians(Ml)) +
    0.1727 * E * Math.sin(radians(Ms)) +
    0.0161 * Math.sin(radians(2 * Ml)) -
    0.0097 * Math.sin(radians(2 * F1)) +
    0.0073 * E * Math.sin(radians(Ml - Ms)) -
    0.005 * E * Math.sin(radians(Ml + Ms)) -
    0.0023 * Math.sin(radians(Ml - 2 * F1)) +
    0.0021 * E * Math.sin(radians(2 * Ms)) +
    0.0012 * Math.sin(radians(Ml + 2 * F1)) +
    0.0006 * E * Math.sin(radians(2 * Ml + Ms)) -
    0.0004 * Math.sin(radians(3 * Ml)) -
    0.0003 * E * Math.sin(radians(Ms + 2 * F1)) +
    0.0003 * Math.sin(radians(A1)) -
    0.0002 * E * Math.sin(radians(Ms - 2 * F1)) -
    0.0002 * E * Math.sin(radians(2 * Ml - Ms)) -
    0.0002 * Math.sin(radians(Ω))

  // Get the maximum of the eclipse, as the Julian Ephemeris Day of Meeus, which is referred to
  // Terrestrial Time (TT) and not to UTC:
  const instant = convertJulianDateToUTC(JDE + corr)

  // Get the maximum of the eclipse in UTC, e.g., the instant less the difference between the two
  // time scales, TT − UTC, which is 69.184 seconds since 2017:
  const maximum = new Date(
    instant.getTime() - (getTerrestrialTime(instant).getTime() - instant.getTime())
  )

  const W = Math.abs(Math.cos(radians(F1)))

  const P =
    0.207 * E * Math.sin(radians(Ms)) +
    0.0024 * E * Math.sin(radians(2 * Ms)) -
    0.0392 * Math.sin(radians(Ml)) +
    0.0116 * Math.sin(radians(2 * Ml)) -
    0.0073 * E * Math.sin(radians(Ml + Ms)) +
    0.0067 * E * Math.sin(radians(Ml - Ms)) +
    0.0118 * Math.sin(radians(2 * F1))

  const Q =
    5.2207 -
    0.0048 * E * Math.cos(radians(Ms)) +
    0.002 * E * Math.cos(radians(2 * Ms)) -
    0.3299 * Math.cos(radians(Ml)) -
    0.006 * E * Math.cos(radians(Ml + Ms)) +
    0.0041 * E * Math.cos(radians(Ml - Ms))

  const u =
    0.0059 +
    0.0046 * E * Math.cos(radians(Ms)) -
    0.0182 * Math.cos(radians(Ml)) +
    0.0004 * Math.cos(radians(2 * Ml)) -
    0.0005 * Math.cos(radians(Ms + Ml))

  // Gamma is the ratio of the distance of the Moon's shadow axis from the
  // center of the Earth to the radius of the Earth:
  const γ = (P * Math.cos(radians(F1)) + Q * Math.sin(radians(F1))) * (1 - 0.0048 * W)

  // The eclipse is central where the axis of the shadow of the Earth crosses the disc of the Moon, e.g.,
  // |γ| is less than the radius of the Moon of ~0.2725 equatorial radii of the Earth:
  const isCentral = Math.abs(γ) < 0.2725

  // The radii at the distance of the Moon, for the penumbral shadow:
  const ρ = 1.2848 + u

  // The radii at the distance of the Moon, for the umbral shadow:
  const σ = 0.7403 - u

  let magnitude = (1.0128 - u - Math.abs(γ)) / 0.545

  let eclipseType = EclipseType.Penumbral

  // If the magnitude is greater than 1, then the eclipse is total:
  if (magnitude > 1) {
    eclipseType = EclipseType.Total
  }

  // If the magnitude is less than 1, but greater than 0, then the eclipse is umbral:
  if (magnitude > 0 && magnitude < 1) {
    eclipseType = EclipseType.Partial
  }

  // If the magnitude is less than 0, then the eclipse is penumbral:
  if (magnitude < 0) {
    magnitude = (1.5573 + u - Math.abs(γ)) / 0.545
    if (magnitude < 0) return false
  }
  // Get the equatorial coordinates of the maximum of the eclipse for the Moon:
  const { ra, dec } = getLunarEquatorialCoordinate(maximum)

  // Convert the equatorial coordinates to horizontal coordinates:
  const { alt, az } = convertEquatorialToHorizontal(maximum, observer, { ra, dec })

  return {
    k,
    JD: JDE + corr,
    type: eclipseType,
    isCentral,
    maximum,
    magnitude,
    alt,
    az,
    ra: ra,
    dec: dec,
    F,
    Ω,
    γ,
    u,
    ρ,
    σ
  }
}

/*****************************************************************************************************************/

/**
 *
 * getSolarEclipse()
 *
 * N.B. The JD of the eclipse is the Julian Ephemeris Day of Meeus, which is referred to Terrestrial
 * Time (TT), and so it differs from the Julian date of its maximum in UTC by TT − UTC, e.g., 69.184
 * seconds since 2017.
 *
 * @param datetime - The date and time to calculate the solar eclipse for.
 * @param observer - The geographic coordinates of the observer.
 * @returns The solar eclipse at the given date and time for the observer.
 */
export function getSolarEclipse(
  datetime: Date,
  observer: GeographicCoordinate
):
  | (Eclipse &
      EquatorialCoordinate & { k: number; JD: number; F: number; Ω: number; γ: number; u: number })
  | false {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date:
  const tt = getTerrestrialTime(datetime)

  // Get the difference in fractional Julian centuries between the target
  // date and J2000.0
  const T = getNumberOfCenturiesSinceJ2000(tt)

  // k represents the number of new moons since the standard epoch J2000:
  const k = snap(datetime, 0)

  // Get the Julian Date of the last new moon:
  const JDE =
    2451550.09766 +
    29.530588861 * k +
    0.00015437 * T ** 2 -
    0.00000015 * T ** 3 +
    0.00000000073 * T ** 4

  // Obtain the Moon's argument of latitude (in degrees):
  let F =
    (160.7108 +
      390.67050284 * k -
      0.0016118 * T ** 2 -
      0.00000227 * T ** 3 +
      0.000000011 * T ** 4) %
    360

  if (F < 0) {
    F += 360
  }

  // There is no eclipse if the absolute value of the sine of the Moon's
  // argument of latitude is greater than 0.36:
  if (Math.abs(Math.sin(radians(F))) > 0.36) return false

  // Get the ecliptic longitude of the ascending node of the mode (in degrees):
  const Ω = (124.7746 - 1.56375588 * k + 0.0020672 * T ** 2 + 0.00000215 * T ** 3) % 360

  const F1 = F - 0.02665 * Math.sin(radians(Ω))

  const A1 = 299.77 + 0.107408 * k - 0.009173 * T ** 2

  // Get the coefficient of eccentricity of the Earth's orbit (dimensionless):
  const E = getCoefficientOfEccentricity(datetime)

  // Get the solar mean anomaly (in degrees):
  const Ms = (2.5534 + 29.1053567 * k - 0.0000014 * T ** 2 - 0.00000011 * T ** 3) % 360

  // Get the lunar mean anomaly (in degrees):
  const Ml =
    (201.5643 +
      385.81693528 * k +
      0.0107582 * T ** 2 +
      0.00001238 * T ** 3 -
      0.000000058 * T ** 4) %
    360

  const corr =
    -0.4075 * Math.sin(radians(Ml)) +
    0.1721 * E * Math.sin(radians(Ms)) +
    0.0161 * Math.sin(radians(2 * Ml)) -
    0.0097 * Math.sin(radians(2 * F1)) +
    0.0073 * E * Math.sin(radians(Ml - Ms)) -
    0.005 * E * Math.sin(radians(Ml + Ms)) -
    0.0023 * Math.sin(radians(Ml - 2 * F1)) +
    0.0021 * E * Math.sin(radians(2 * Ms)) +
    0.0012 * Math.sin(radians(Ml + 2 * F1)) +
    0.0006 * E * Math.sin(radians(2 * Ml + Ms)) -
    0.0004 * Math.sin(radians(3 * Ml)) -
    0.0003 * E * Math.sin(radians(Ms + 2 * F1)) +
    0.0003 * Math.sin(radians(A1)) -
    0.0002 * E * Math.sin(radians(Ms - 2 * F1)) -
    0.0002 * E * Math.sin(radians(2 * Ml - Ms)) -
    0.0002 * Math.sin(radians(Ω))

  // Get the maximum of the eclipse, as the Julian Ephemeris Day of Meeus, which is referred to
  // Terrestrial Time (TT) and not to UTC:
  const instant = convertJulianDateToUTC(JDE + corr)

  // Get the maximum of the eclipse in UTC, e.g., the instant less the difference between the two
  // time scales, TT − UTC, which is 69.184 seconds since 2017:
  const maximum = new Date(
    instant.getTime() - (getTerrestrialTime(instant).getTime() - instant.getTime())
  )

  const W = Math.abs(Math.cos(radians(F1)))

  const P =
    0.207 * E * Math.sin(radians(Ms)) +
    0.0024 * E * Math.sin(radians(2 * Ms)) -
    0.0392 * Math.sin(radians(Ml)) +
    0.0116 * Math.sin(radians(2 * Ml)) -
    0.0073 * E * Math.sin(radians(Ml + Ms)) +
    0.0067 * E * Math.sin(radians(Ml - Ms)) +
    0.0118 * Math.sin(radians(2 * F1))

  const Q =
    5.2207 -
    0.0048 * E * Math.cos(radians(Ms)) +
    0.002 * E * Math.cos(radians(2 * Ms)) -
    0.3299 * Math.cos(radians(Ml)) -
    0.006 * E * Math.cos(radians(Ml + Ms)) +
    0.0041 * E * Math.cos(radians(Ml - Ms))

  const u =
    0.0059 +
    0.0046 * E * Math.cos(radians(Ms)) -
    0.0182 * Math.cos(radians(Ml)) +
    0.0004 * Math.cos(radians(2 * Ml)) -
    0.0005 * Math.cos(radians(Ms + Ml))

  // Gamma is the ratio of the distance of the Moon's shadow axis from the
  // center of the Earth to the radius of the Earth:
  const γ = (P * Math.cos(radians(F1)) + Q * Math.sin(radians(F1))) * (1 - 0.0048 * W)

  // Determine the type of eclipse.

  // If the gamma value is greater than 1.5433 + u, then the eclipse is not
  // visible from the Earth's surface:
  if (Math.abs(γ) > 1.5433 + u) return false

  // Assume the eclipse is total to begin with:
  let eclipseType = EclipseType.Total

  const isCentral = Math.abs(γ) < 0.9972

  if (!isCentral) {
    eclipseType = EclipseType.Partial
  }

  if (isCentral && u > 0.0047) {
    eclipseType = EclipseType.Annular
  }

  if (isCentral && u > 0 && u < 0.0047) {
    eclipseType =
      u < 0.00464 * Math.sqrt(1 - γ ** 2) ? EclipseType.AnnularTotal : EclipseType.Annular
  }

  let magnitude: number | undefined

  if (eclipseType === EclipseType.Partial) {
    magnitude = (1.5433 + u - Math.abs(γ)) / (0.5461 + 2 * u)
  }

  if (
    eclipseType === EclipseType.Total ||
    eclipseType === EclipseType.Annular ||
    eclipseType === EclipseType.AnnularTotal
  ) {
    // The radius of the umbral cone, u, is given in the fundamental plane, e.g., the plane through the centre
    // of the Earth that is perpendicular to the axis of the shadow of the Moon. The observer at greatest
    // eclipse is on the surface of the Earth, and so is nearer to the Moon by √(1 − γ²) equatorial radii of
    // the Earth, where the umbral cone is narrower by 0.00464 per equatorial radius:
    const ρ = u - 0.00464 * Math.sqrt(1 - γ ** 2)

    // The magnitude of a central eclipse is the ratio of the apparent diameter of the Moon to that of the
    // Sun, as seen from the surface of the Earth at greatest eclipse:
    magnitude = 1 - ρ / (0.27305 + ρ)
  }

  // Get the equatorial coordinates of the maximum of the eclipse for the Moon:
  const { ra, dec } = getLunarEquatorialCoordinate(maximum)

  // Convert the equatorial coordinates to horizontal coordinates:
  const { alt, az } = convertEquatorialToHorizontal(maximum, observer, { ra, dec })

  // If the altitude of the Moon is less than 0 degrees, then the eclipse is
  // not visible from the observer's location:
  if (alt < 0) return false

  // [TBI]: Calculate the approximate time when the eclipse begins and ends using
  // the Moon's angular diameter and the observer's location.
  // Search +/- 0.5 degrees around the maximum of the eclipse to find the time
  // when the eclipse begins and ends:
  // let interval = undefined

  return {
    k,
    JD: JDE + corr,
    type: eclipseType,
    isCentral,
    maximum,
    magnitude,
    alt,
    az,
    ra: ra,
    dec: dec,
    F,
    Ω,
    γ,
    u
  }
}

/*****************************************************************************************************************/

/**
 *
 * isLunarEclipse()
 *
 * N.B. A lunar eclipse is taken to be in progress within 3.5 hours of its maximum, e.g., the Moon
 * takes up to ~3.5 hours either side of its maximum to cross the penumbra of the Earth's shadow.
 *
 * @param datetime - The date and time to calculate the lunar eclipse for.
 * @param observer - The geographic coordinates of the observer.
 * @returns The lunar eclipse at the given date and time for the observer or false if no eclipse occurs.
 *
 */
export function isLunarEclipse(
  datetime: Date,
  observer: GeographicCoordinate
):
  | (Eclipse &
      EquatorialCoordinate & {
        k: number
        F: number
        Ω: number
        γ: number
        u: number
      })
  | false {
  // The threshold for a lunar eclipse to occur:
  // Anything greater than this value means that the Moon is not within the
  // threshold of the ascending node and a lunar eclipse cannot occur.
  const threshold = 18.25 // in degrees (18°15' in decimal degrees)

  // Get the Moon's true orbital longitude:
  const λt = getLunarTrueEclipticLongitude(datetime)

  // Get the corrected ecliptic longitude of the ascending node:
  const Ωcorr = getLunarCorrectedEclipticLongitudeOfTheAscendingNode(datetime)

  // Get the difference in longitude between the Moon and the ascending node, reduced into the
  // range [0, 180), e.g., as the two nodes of the Moon's orbit lie 180° apart:
  const d = (((λt - Ωcorr) % 180) + 180) % 180

  // Get the angular distance of the Moon from the nearer of the two nodes, in the range [0, 90]:
  const distance = Math.min(d, 180 - d)

  // Check if the Moon is within the threshold of a node, if not we cannot have a lunar eclipse:
  if (distance > threshold) {
    return false
  }

  // If the Moon is within the threshold of a node, then we can have a lunar eclipse:
  const eclipse = getLunarEclipse(datetime, observer)

  if (!eclipse) {
    return false
  }

  // N.B. The Moon is within the threshold of a node for days either side of an eclipse, e.g., at the
  // New Moon two weeks before it, and so the eclipse is only in progress at the given date and time
  // where it is within the duration of the eclipse either side of its maximum:
  return Math.abs(datetime.getTime() - eclipse.maximum.getTime()) > 3.5 * 3600000 ? false : eclipse
}

/*****************************************************************************************************************/

/**
 *
 * isSolarEclipse()
 *
 * N.B. A solar eclipse is taken to be in progress within 3 hours of its maximum, e.g., the partial
 * phases of an eclipse sweep the Earth for up to ~3 hours either side of its maximum.
 *
 * @param datetime - The date and time to calculate the solar eclipse for.
 * @param observer - The geographic coordinates of the observer.
 * @returns The solar eclipse at the given date and time for the observer or false if no eclipse occurs.
 *
 */
export function isSolarEclipse(
  datetime: Date,
  observer: GeographicCoordinate
):
  | (Eclipse &
      EquatorialCoordinate & {
        k: number
        F: number
        Ω: number
        γ: number
        u: number
      })
  | false {
  // The threshold for a solar eclipse to occur:
  // Anything greater than this value means that the Moon is not within the
  // threshold of the ascending node and a solar eclipse cannot occur.
  const threshold = 18.5166666666667 // in degrees (18°31' in decimal degrees)

  // Get the Moon's true orbital longitude:
  const λt = getLunarTrueEclipticLongitude(datetime)

  // Get the corrected ecliptic longitude of the ascending node:
  const Ωcorr = getLunarCorrectedEclipticLongitudeOfTheAscendingNode(datetime)

  // Get the difference in longitude between the Moon and the ascending node, reduced into the
  // range [0, 180), e.g., as the two nodes of the Moon's orbit lie 180° apart:
  const d = (((λt - Ωcorr) % 180) + 180) % 180

  // Get the angular distance of the Moon from the nearer of the two nodes, in the range [0, 90]:
  const distance = Math.min(d, 180 - d)

  // Check if the Moon is within the threshold of a node, if not we cannot have a solar eclipse:
  if (distance > threshold) {
    return false
  }

  // If the Moon is within the threshold of a node, then we can have a solar eclipse:
  const eclipse = getSolarEclipse(datetime, observer)

  if (!eclipse) {
    return false
  }

  // N.B. The Moon is within the threshold of a node for days either side of an eclipse, e.g., at the
  // Full Moon two weeks before it, and so the eclipse is only in progress at the given date and time
  // where it is within the duration of the eclipse either side of its maximum:
  return Math.abs(datetime.getTime() - eclipse.maximum.getTime()) > 3 * 3600000 ? false : eclipse
}

/*****************************************************************************************************************/

// Get the Saros number of the solar eclipse season nearest to the given Julian date.
function getSarosNumberOfEclipseSeason(JD: number): number {
  // Get the number of Gregorian years since the 1st of January 1 BC, in the proleptic Gregorian calendar:
  const y = 2000 + (JD - J2000 + 0.5) / 365.2425

  // Get the index of the eclipse season:
  const index = Math.floor((y + 2882.55) * 2.1074515 + 0.5)

  // Get the number of times a five month period separates two successive eclipses:
  const N5 = Math.floor(
    index / 7.62263 +
      1.024 -
      (index / 2.107452 / 17200) ** 2 -
      (index / 2.107452 / 22300) ** 3 +
      0.09 * Math.sin((index - 0.79) / 0.3354265)
  )

  return 5 * index - 38 * N5
}

/*****************************************************************************************************************/

/**
 *
 * getLunarSarosNumber()
 *
 * The Saros number of a lunar eclipse is the number of the series it belongs to, where the eclipses of a
 * series follow one another every 223 lunations, e.g., ~18 years, 11 days and 8 hours.
 *
 * N.B. The given date may be approximate, e.g., it resolves the Saros number of the lunar eclipse nearest to
 * it, whether or not an eclipse is in progress. Two lunar eclipses may share an eclipse season, one lunation
 * apart, and there it is that of the eclipse at the Full Moon nearest to the given date.
 *
 * N.B. The two eclipses of a shared season are told apart by getLunarEclipse(), which is reliable from ~1100 BC
 * to ~3100 AD. Outside of it, both take the one Saros number of their season, as does an eclipse that only
 * grazes the penumbra, where getLunarEclipse() does not return it, e.g., the 18th of July 2027.
 *
 * @param datetime - The date and time to calculate the Saros number for.
 * @returns The Saros number of the lunar eclipse nearest to the given date and time.
 *
 */
export function getLunarSarosNumber(datetime: Date): number {
  const JD = getJulianDate(datetime)

  // Each lunar eclipse is followed half a Saros later, e.g., 111.5 lunations, by a solar eclipse season whose
  // Saros number is 7 more than that of the lunar eclipse:
  const saros = getSarosNumberOfEclipseSeason(JD + 111.5 * 29.530588861) - 7

  // Get the number of new moons since the standard epoch J2000 of the Full Moon nearest to the given date:
  const k = Math.round((JD - 2451550.09766) / 29.530588861 - 0.5) + 0.5

  // The Saros number of the season is that of only one of its eclipses. The Saros number increases by 38 each
  // lunation, modulo the 223 lunations of a Saros, and so where the nearest Full Moon is the other eclipse of
  // the season, its Saros number is 38 either side of that of the season:
  const other = [saros - 38, saros + 38].find(s => (s - 105 - 38 * (k + 111.5)) % 223 === 0)

  if (other === undefined) {
    return saros
  }

  const fullMoon = convertJulianDateToUTC(2451550.09766 + 29.530588861 * k)

  // N.B. A lunar eclipse is returned wherever the observer is, e.g., whether or not the Moon is risen:
  const eclipse = getLunarEclipse(fullMoon, { latitude: 0, longitude: 0 })

  // Otherwise, the nearest Full Moon is not an eclipse, and the Saros number is that of the season:
  return eclipse && eclipse.k === k ? other : saros
}

/*****************************************************************************************************************/

/**
 *
 * getSolarSarosNumber()
 *
 * The Saros number of a solar eclipse is the number of the series it belongs to, where the eclipses of a
 * series follow one another every 223 lunations, e.g., ~18 years, 11 days and 8 hours.
 *
 * N.B. The given date may be approximate, e.g., it resolves the Saros number of the solar eclipse nearest to
 * it, whether or not an eclipse is in progress. Two solar eclipses may share an eclipse season, one lunation
 * apart, and there it is that of the eclipse at the New Moon nearest to the given date.
 *
 * N.B. The two eclipses of a shared season are told apart by getSolarEclipse(), which is reliable from ~1100 BC
 * to ~3100 AD. Outside of it, both take the one Saros number of their season.
 *
 * @param datetime - The date and time to calculate the Saros number for.
 * @returns The Saros number of the solar eclipse nearest to the given date and time.
 *
 */
export function getSolarSarosNumber(datetime: Date): number {
  const JD = getJulianDate(datetime)

  // Get the Saros number of the eclipse season:
  const saros = getSarosNumberOfEclipseSeason(JD)

  // Get the number of new moons since the standard epoch J2000 of the New Moon nearest to the given date:
  const k = Math.round((JD - 2451550.09766) / 29.530588861)

  // The Saros number of the season is that of only one of its eclipses. The Saros number increases by 38 each
  // lunation, modulo the 223 lunations of a Saros, and so where the nearest New Moon is the other eclipse of
  // the season, its Saros number is 38 either side of that of the season:
  const other = [saros - 38, saros + 38].find(s => (s - 112 - 38 * k) % 223 === 0)

  if (other === undefined) {
    return saros
  }

  const newMoon = convertJulianDateToUTC(2451550.09766 + 29.530588861 * k)

  // The Sun is above the horizon of one of any two observers on opposite sides of the Earth, and so if there
  // is an eclipse at the New Moon it is seen by at least one of them:
  const eclipse =
    getSolarEclipse(newMoon, { latitude: 0, longitude: 0 }) ||
    getSolarEclipse(newMoon, { latitude: 0, longitude: 180 })

  // Otherwise, the nearest New Moon is not an eclipse, and the Saros number is that of the season:
  return eclipse && eclipse.k === k ? other : saros
}

/*****************************************************************************************************************/
