/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/moon
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { getApparentHourAngle, getHourAngle } from './astrometry'

import type { GregorianMonth } from './calendar'

import type { EclipticCoordinate, EquatorialCoordinate, GeographicCoordinate } from './common'

import { AU_IN_METERS, EARTH_RADIUS, J2000 } from './constants'

import { earth } from './earth'

import { getObliquityOfTheEcliptic } from './ecliptic'

import { getJulianDate, getNumberOfCenturiesSinceJ2000, getTerrestrialTime } from './epoch'

import { getCorrectionToEquatorialForNutation } from './nutation'

import { getLocalHorizon } from './observer'

import { getFOrbitalParameter } from './orbit'

import { getSolarEclipticLongitude, getSolarMeanAnomaly } from './sun'

import { convertRadiansToDegrees as degrees, convertDegreesToRadians as radians } from './utilities'

/*****************************************************************************************************************/

/**
 *
 *
 * Lunation 1st as the first new moon of 1923 at approximately 02:41 UTC,
 * January 17, 1923 as per Ernest William Brown's lunar theory.
 *
 *
 */
export const LUNATION_BASE_JULIAN_DAY = 2423436.6115277777

/*****************************************************************************************************************/

/**
 *
 *
 * The time between two identical Lunar syzygies, equivalent of 29.53059
 * Earth days, which is based on Mean Synodic Month, 2000 AD mean solar days.
 *
 *
 */
export const LUNAR_SYNODIC_MONTH = 29.530588853

/*****************************************************************************************************************/

/**
 *
 * The standard refraction at the horizon at which the Moon rises and sets (in degrees), e.g., the
 * standard almanac convention of the ~34 arcminutes of refraction at the horizon, which with the
 * horizontal parallax of the Moon resolves the geocentric altitude of its centre at which its upper
 * limb appears to touch the horizon (Meeus, Astronomical Algorithms, 2nd ed., Chapter 15).
 *
 */
export const LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET = 0.5667 as const

/*****************************************************************************************************************/

// I have named the full moons after the Native American names for the full moons in full knowledge that
// not all Native American tribes have the same names for the full moons (e.g., Moons of the Anishinaabeg).
// I have chosen to use the names from the Algonquin tribes as they are the most commonly known and used
// in modern culture, due to colonial "supremecy" and the fact that the Algonquin tribes were the first
// to be encountered by European settlers in the New World.
export type AlgonquinMoonNames =
  | 'Wolf Moon'
  | 'Snow Moon'
  | 'Worm Moon'
  | 'Pink Moon'
  | 'Flower Moon'
  | 'Strawberry Moon'
  | 'Buck Moon'
  | 'Sturgeon Moon'
  | 'Corn Moon'
  | "Hunter's Moon"
  | 'Beaver Moon'
  | 'Cold Moon'

/*****************************************************************************************************************/

export type AnishinaabegMoonNames =
  | 'Spirit Moon'
  | 'Bear Moon'
  | 'Snow Crust Moon'
  | 'Broken Snowshoe Moon'
  | 'Sucker Moon'
  | 'Blooming Moon'
  | 'Berry Moon'
  | 'Grain Moon'
  | 'Changing Leaves Moon'
  | 'Falling Leaves Moon'
  | 'Freezing Moon'
  | 'Little Spirit Moon'

/*****************************************************************************************************************/

// I have also included the "Blue Moon" as a colloquial name for the second full
// moon in a calendar month as it is a common term, as well as the "Harvest Moon" which is
// a common term for the full moon nearest the autumnal equinox.
export type ColloquialMoonNames =
  | AlgonquinMoonNames
  | AnishinaabegMoonNames
  | 'Harvest Moon'
  | 'Blue Moon'

/*****************************************************************************************************************/

export const names = new Map<GregorianMonth, Set<AlgonquinMoonNames | AnishinaabegMoonNames>>([
  ['January', new Set(['Wolf Moon', 'Spirit Moon'])],
  ['February', new Set(['Snow Moon', 'Bear Moon'])],
  ['March', new Set(['Worm Moon', 'Snow Crust Moon'])],
  ['April', new Set(['Pink Moon', 'Broken Snowshoe Moon'])],
  ['May', new Set(['Flower Moon', 'Sucker Moon'])],
  ['June', new Set(['Strawberry Moon', 'Blooming Moon'])],
  ['July', new Set(['Buck Moon', 'Berry Moon'])],
  ['August', new Set(['Sturgeon Moon', 'Grain Moon'])],
  ['September', new Set(['Corn Moon', 'Changing Leaves Moon'])],
  ['October', new Set(["Hunter's Moon", 'Falling Leaves Moon'])],
  ['November', new Set(['Beaver Moon', 'Freezing Moon'])],
  ['December', new Set(['Cold Moon', 'Little Spirit Moon'])]
])

/*****************************************************************************************************************/

export const Phases = {
  New: 'New',
  WaxingCrescent: 'Waxing Crescent',
  FirstQuarter: 'First Quarter',
  WaxingGibbous: 'Waxing Gibbous',
  Full: 'Full',
  WaningGibbous: 'Waning Gibbous',
  LastQuarter: 'Last Quarter',
  WaningCrescent: 'Waning Crescent',
  Invalid: 'Invalid'
} as const

export type Phase = (typeof Phases)[keyof typeof Phases]

/*****************************************************************************************************************/

export function getLunarAnnualEquationCorrection(datetime: Date): number {
  // Correct for the Sun's mean anomaly:
  const M = radians(getSolarMeanAnomaly(datetime))

  // Get the annual equation correction:
  return 0.1858 * Math.sin(M)
}

/*****************************************************************************************************************/

/**
 *
 * getLunarMeanAnomaly()
 *
 * The Moon's mean anomaly is the angle between perigee and the Moon's current position.
 *
 * @param datetime - The date to calculate the Moon's mean anomaly for.
 * @returns The Moon's mean anomaly at the given date.
 *
 */
export function getLunarMeanAnomaly(datetime: Date): number {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date:
  const tt = getTerrestrialTime(datetime)

  // Calculate the number of centuries since J2000.0:
  const T = getNumberOfCenturiesSinceJ2000(tt)

  // Get the Moon's mean anomaly at the current epoch relative to J2000:
  let M =
    (134.9634114 + 477198.8676313 * T + 0.008997 * T ** 2 + T ** 3 / 69699 - T ** 4 / 14712000) %
    360

  // Correct for negative angles
  if (M < 0) {
    M += 360
  }

  return M
}

/*****************************************************************************************************************/

/**
 *
 * getLunarMeanGeometricLongitude()
 *
 * The Moon's mean geometric longitude is the angle between the Moon's current
 * position and the vernal equinox.
 *
 * @param datetime - The date to calculate the Moon's mean geometric longitude for.
 * @returns The Moon's mean geometric longitude at the given date.
 *
 */
export function getLunarMeanGeometricLongitude(datetime: Date): number {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date:
  const tt = getTerrestrialTime(datetime)

  // Calculate the number of centuries since J2000.0:
  const T = getNumberOfCenturiesSinceJ2000(tt)

  let l =
    (218.3164477 + 481267.88123421 * T - 0.0015786 * T ** 2 + T ** 3 / 538841 - T ** 4 / 65194000) %
    360

  // Correct for negative angles
  if (l < 0) {
    l += 360
  }

  return l
}

/*****************************************************************************************************************/

/**
 *
 * getLunarArgumentOfLatitude()
 *
 * The Moon's argument of latitude is the angle between the Moon's current
 * position and the vernal equinox.
 *
 * @param datetime - The date to calculate the Moon's argument of latitude for.
 * @returns The Moon's argument of latitude at the mean new Moon nearest the given date.
 *
 */
export function getLunarArgumentOfLatitude(datetime: Date): number {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date:
  const tt = getTerrestrialTime(datetime)

  // Calculate the number of centuries since J2000.0:
  const T = getNumberOfCenturiesSinceJ2000(tt)

  // k represents the number of new moons since the standard epoch J2000:
  const k = Math.round(T * 1236.85)

  // Get the Moon's argument of latitude at the current epoch relative to J2000:
  let F =
    (160.7108 +
      390.67050284 * k -
      0.0016118 * T ** 2 -
      0.00000227 * T ** 3 -
      0.000000011 * T ** 4) %
    360

  if (F < 0) {
    F += 360
  }

  return F
}

/*****************************************************************************************************************/

/**
 *
 * getLunarMeanEclipticLongitude()
 *
 * The mean lunar ecliptic longitude is the ecliptic longitude of the Moon
 * if the Moon's orbit where free of perturbations
 *
 * @param datetime - The date to calculate the Moon's mean ecliptic longitude for.
 * @returns The Moon's mean ecliptic longitude at the given date.
 *
 */
export function getLunarMeanEclipticLongitude(datetime: Date): number {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date:
  const tt = getTerrestrialTime(datetime)

  // Get the Julian date:
  const JD = getJulianDate(tt)

  // Get the number of days since the standard epoch J2000:
  const De = JD - J2000

  // Get the uncorrected mean ecliptic longitude, e.g., which advances by 481267.88123421° per Julian century of
  // 36525 days (Meeus, Equation 47.1):
  let λ = (13.1763964746 * De + 218.31643388) % 360

  // Correct for negative angles
  if (λ < 0) {
    λ += 360
  }

  return λ
}

/*****************************************************************************************************************/

export function getLunarEvectionCorrection(datetime: Date): number {
  // Get the Moon's mean anomaly at the current epoch relative to J2000:
  const M = radians(getLunarMeanAnomaly(datetime))

  // Get the Moon's mean ecliptic longitude:
  const λ = radians(getLunarMeanEclipticLongitude(datetime))

  // Get the Sun's mean ecliptic longitude:
  const l = radians(getSolarEclipticLongitude(datetime))

  // Get the avection correction:
  return 1.2739 * Math.sin(2 * (λ - l) - M)
}

/*****************************************************************************************************************/

/**
 *
 * getLunarEvectionCorrectionToDistance()
 *
 * The evection is the perturbation of the eccentricity of the Moon's orbit by the Sun, which
 * displaces the Moon in its distance from the Earth as well as in its longitude, e.g., by up to
 * ~3,699 km either side of the distance of the unperturbed orbit.
 *
 * @param datetime - The date to calculate the evection correction to the Moon's distance for.
 * @returns The correction to the Moon's distance due to the evection (in metres).
 *
 */
export function getLunarEvectionCorrectionToDistance(datetime: Date): number {
  // Get the Moon's mean anomaly at the current epoch relative to J2000:
  const M = radians(getLunarMeanAnomaly(datetime))

  // Get the Moon's mean ecliptic longitude:
  const λ = radians(getLunarMeanEclipticLongitude(datetime))

  // Get the Sun's ecliptic longitude:
  const l = radians(getSolarEclipticLongitude(datetime))

  // Get the evection correction to the distance, e.g., the argument is that of the evection in longitude, and
  // the amplitude is that of the term in 2D − M′ of the distance of the Moon (Meeus, Table 47.A):
  return -3699111 * Math.cos(2 * (λ - l) - M)
}

/*****************************************************************************************************************/

/**
 *
 * getLunarVariationCorrectionToDistance()
 *
 * The variation is the perturbation of the Moon's orbit by the Sun with the elongation of the Moon
 * from the Sun, which displaces the Moon in its distance from the Earth as well as in its longitude,
 * e.g., by up to ~2,956 km either side of the distance of the unperturbed orbit, nearer at the new
 * and full Moon and further at the quarters.
 *
 * @param datetime - The date to calculate the variation correction to the Moon's distance for.
 * @returns The correction to the Moon's distance due to the variation (in metres).
 *
 */
export function getLunarVariationCorrectionToDistance(datetime: Date): number {
  // Get the Moon's mean ecliptic longitude:
  const λ = radians(getLunarMeanEclipticLongitude(datetime))

  // Get the Sun's ecliptic longitude:
  const l = radians(getSolarEclipticLongitude(datetime))

  // Get the variation correction to the distance, e.g., the argument is twice the elongation of the Moon from
  // the Sun, and the amplitude is that of the term in 2D of the distance of the Moon (Meeus, Table 47.A):
  return -2955968 * Math.cos(2 * (λ - l))
}

/*****************************************************************************************************************/

/**
 *
 * getLunarMeanEclipticLongitudeOfTheAscendingNode()
 *
 * The mean lunar ecliptic longitude of the ascending node is the angle where
 * the Moon's orbit crosses the ecliptic at the current epoch relative to J2000.
 *
 * @param datetime - The date to calculate the Moon's mean ecliptic longitude of the ascending node for.
 * @returns The Moon's mean ecliptic longitude of the ascending node at the given date.
 *
 */
export function getLunarMeanEclipticLongitudeOfTheAscendingNode(datetime: Date): number {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date:
  const tt = getTerrestrialTime(datetime)

  // Get the number of days since the standard epoch J2000:
  const d = getJulianDate(tt) - J2000

  // Get the Moon's ecliptic longitude of the ascending node at the current epoch relative to J2000:
  let Ω = (125.044522 - 0.0529539 * d) % 360

  // Correct for negative angles
  if (Ω < 0) {
    Ω += 360
  }

  return Ω
}

/*****************************************************************************************************************/

export function getLunarMeanAnomalyCorrection(datetime: Date): number {
  // Get the annual equation correction:
  const Ae = getLunarAnnualEquationCorrection(datetime)

  // Get the evection correction:
  const Ev = getLunarEvectionCorrection(datetime)

  // Get the mean anomaly for the Moon:
  const M = getLunarMeanAnomaly(datetime)

  // Correct for the Sun's mean anomaly:
  const S = radians(getSolarMeanAnomaly(datetime))

  // Get the mean anomaly correction:
  let Ca = (M + Ev - Ae - 0.37 * Math.sin(S)) % 360

  // Correct for negative angles
  if (Ca < 0) {
    Ca += 360
  }

  return Ca
}

/*****************************************************************************************************************/

/**
 *
 * getLunarTrueAnomaly()
 *
 * The true anomaly of the Moon is the angle between the perigee and the
 * current position of the Moon, as seen from the Earth.
 *
 * @param datetime - The date to calculate the Moon's true anomaly for.
 * @returns The Moon's true anomaly in degrees.
 */
export function getLunarTrueAnomaly(datetime: Date): number {
  // Get the mean anomaly correction:
  const Ca = getLunarMeanAnomalyCorrection(datetime)

  // Get the equation of the centre, e.g., the displacement of the Moon from its mean position in
  // its orbit due to the eccentricity of the orbit, to the second order in the eccentricity:
  const Ec = 6.2886 * Math.sin(radians(Ca)) + 0.214 * Math.sin(radians(2 * Ca))

  // The true anomaly is the corrected mean anomaly displaced by the equation of the centre:
  let ν = (Ca + Ec) % 360

  // Correct for negative angles
  if (ν < 0) {
    ν += 360
  }

  return ν
}

/*****************************************************************************************************************/

/**
 *
 * getLunarTrueEclipticLongitude()
 *
 * The corrected lunar ecliptic longitude is the ecliptic longitude of the Moon
 * if the Moon's orbit where free of perturbations.
 *
 * @param datetime - The date to calculate the Moon's true ecliptic longitude for.
 * @returns The Moon's true ecliptic longitude in degrees.
 *
 */
export function getLunarTrueEclipticLongitude(datetime: Date): number {
  // Get the mean ecliptic longitude:
  let λ = getLunarMeanEclipticLongitude(datetime)

  // Get the annual equation correction:
  const Ae = getLunarAnnualEquationCorrection(datetime)

  // Get the evection correction:
  const Ev = getLunarEvectionCorrection(datetime)

  // Get the mean anomaly correction:
  const Ca = getLunarMeanAnomalyCorrection(datetime)

  // Get the equation of the centre, e.g., the true anomaly less the corrected mean anomaly:
  const Ec = 6.2886 * Math.sin(radians(Ca)) + 0.214 * Math.sin(radians(2 * Ca))

  // Get the corrected ecliptic longitude:
  λ = (λ + Ev + Ec - Ae) % 360

  // Correct for negative angles
  if (λ < 0) {
    λ += 360
  }

  // Get the solar ecliptic longitude:
  const L = getSolarEclipticLongitude(datetime)

  // Get the correction of variation:
  const V = 0.6583 * Math.sin(2 * radians(λ - L))

  let λt = (λ + V) % 360

  // Correct for negative angles
  if (λt < 0) {
    λt += 360
  }

  return λt
}

/*****************************************************************************************************************/

/**
 *
 * getLunarCorrectedEclipticLongitudeOfTheAscendingNode()
 *
 * The corrected lunar ecliptic longitude of the ascending node is the angle where
 * the Moon's orbit crosses the ecliptic corrected for perturbations in the
 * Moon's orbit due to the Sun.
 *
 * @param datetime - The date to calculate the Moon's corrected ecliptic latitude for.
 * @returns The Moon's corrected ecliptic latitude in degrees.
 *
 */
export function getLunarCorrectedEclipticLongitudeOfTheAscendingNode(datetime: Date): number {
  // Get the ecliptic longitude of the ascending node:
  const Ω = getLunarMeanEclipticLongitudeOfTheAscendingNode(datetime)

  // Get the solar mean anomaly:
  const M = getSolarMeanAnomaly(datetime)

  return Ω - 0.16 * Math.sin(radians(M))
}

/*****************************************************************************************************************/

/**
 *
 * getLunarEclipticLongitude()
 *
 * The geometric ecliptic longitude of the Moon, as seen from the centre of the Earth, referred to
 * the mean ecliptic and equinox of the date, e.g., the mean longitude of the Moon displaced by the
 * 59 periodic terms of the truncated ELP-2000/82 theory of Meeus (Astronomical Algorithms, ch. 47)
 * and its three additive terms, as ERFA moon98 resolves it, which is accurate to ~10 arcseconds.
 *
 * @param datetime - The date to calculate the Moon's ecliptic longitude for.
 * @returns The Moon's ecliptic longitude in degrees.
 *
 */
export function getLunarEclipticLongitude(datetime: Date): number {
  // The series is referred to Terrestrial Time, and so it is resolved at the Terrestrial Time of
  // the given date:
  const T = getNumberOfCenturiesSinceJ2000(getTerrestrialTime(datetime))

  // The mean longitude of the Moon, referred to the mean equinox of the date:
  const L = getLunarMeanGeometricLongitude(datetime)

  // The mean elongation of the Moon, e.g., there is no function for it in this module:
  const D =
    297.8501921 + 445267.1114034 * T - 0.0018819 * T ** 2 + T ** 3 / 545868 + T ** 4 / 113065000

  // The mean anomaly of the Sun:
  const M = getSolarMeanAnomaly(datetime)

  // The mean anomaly of the Moon:
  const Mʹ = getLunarMeanAnomaly(datetime)

  // The mean distance of the Moon from its ascending node at the date, e.g., and not at the nearest
  // mean new Moon, as getLunarArgumentOfLatitude() resolves it:
  const F =
    93.272095 + 483202.0175233 * T - 0.0036539 * T ** 2 + T ** 3 / 3526000 + T ** 4 / 863310000

  // The arguments of the additive terms, due to Venus (A1) and to Jupiter (A2):
  const A1 = 119.75 + 131.849 * T

  const A2 = 53.09 + 479264.29 * T

  // The decrease of the eccentricity of the orbit of the Earth, which scales the terms in the mean
  // anomaly of the Sun by E, and those in twice it by E²:
  const E = 1 - 0.002516 * T - 0.0000074 * T ** 2

  // The periodic terms in longitude, as multiples of D, M, Mʹ and F, and their coefficients (in
  // degrees):
  const terms: [number, number, number, number, number][] = [
    [0, 0, 1, 0, 6.288774],
    [2, 0, -1, 0, 1.274027],
    [2, 0, 0, 0, 0.658314],
    [0, 0, 2, 0, 0.213618],
    [0, 1, 0, 0, -0.185116],
    [0, 0, 0, 2, -0.114332],
    [2, 0, -2, 0, 0.058793],
    [2, -1, -1, 0, 0.057066],
    [2, 0, 1, 0, 0.053322],
    [2, -1, 0, 0, 0.045758],
    [0, 1, -1, 0, -0.040923],
    [1, 0, 0, 0, -0.03472],
    [0, 1, 1, 0, -0.030383],
    [2, 0, 0, -2, 0.015327],
    [0, 0, 1, 2, -0.012528],
    [0, 0, 1, -2, 0.01098],
    [4, 0, -1, 0, 0.010675],
    [0, 0, 3, 0, 0.010034],
    [4, 0, -2, 0, 0.008548],
    [2, 1, -1, 0, -0.007888],
    [2, 1, 0, 0, -0.006766],
    [1, 0, -1, 0, -0.005163],
    [1, 1, 0, 0, 0.004987],
    [2, -1, 1, 0, 0.004036],
    [2, 0, 2, 0, 0.003994],
    [4, 0, 0, 0, 0.003861],
    [2, 0, -3, 0, 0.003665],
    [0, 1, -2, 0, -0.002689],
    [2, 0, -1, 2, -0.002602],
    [2, -1, -2, 0, 0.00239],
    [1, 0, 1, 0, -0.002348],
    [2, -2, 0, 0, 0.002236],
    [0, 1, 2, 0, -0.00212],
    [0, 2, 0, 0, -0.002069],
    [2, -2, -1, 0, 0.002048],
    [2, 0, 1, -2, -0.001773],
    [2, 0, 0, 2, -0.001595],
    [4, -1, -1, 0, 0.001215],
    [0, 0, 2, 2, -0.00111],
    [3, 0, -1, 0, -0.000892],
    [2, 1, 1, 0, -0.00081],
    [4, -1, -2, 0, 0.000759],
    [0, 2, -1, 0, -0.000713],
    [2, 2, -1, 0, -0.0007],
    [2, 1, -2, 0, 0.000691],
    [2, -1, 0, -2, 0.000596],
    [4, 0, 1, 0, 0.000549],
    [0, 0, 4, 0, 0.000537],
    [4, -1, 0, 0, 0.00052],
    [1, 0, -2, 0, -0.000487],
    [2, 1, 0, -2, -0.000399],
    [0, 0, 2, -2, -0.000381],
    [1, 1, 1, 0, 0.000351],
    [3, 0, -2, 0, -0.00034],
    [4, 0, -3, 0, 0.00033],
    [2, -1, 2, 0, 0.000327],
    [0, 2, 1, 0, -0.000323],
    [1, 1, -1, 0, 0.000299],
    [2, 0, 3, 0, 0.000294]
  ]

  // The additive terms in longitude (in degrees):
  let Σl =
    0.003958 * Math.sin(radians(A1)) +
    0.001962 * Math.sin(radians(L - F)) +
    0.000318 * Math.sin(radians(A2))

  for (const [d, m, mʹ, f, l] of terms) {
    Σl += l * E ** Math.abs(m) * Math.sin(radians(d * D + m * M + mʹ * Mʹ + f * F))
  }

  // Calculate the ecliptic longitude of the Moon (in degrees):
  let λ = (L + Σl) % 360

  // Correct for negative angles
  if (λ < 0) {
    λ += 360
  }

  return λ
}

/*****************************************************************************************************************/

/**
 *
 * getLunarEclipticLatitude()
 *
 * The ecliptic latitude for the Moon is the angle between the ecliptic and
 * the current position of the Moon, as seen from the centre of the Earth,
 * corrected for the equation of center and the Moon's ecliptic longitude at
 * perigee at the epoch.
 *
 * @param datetime - The date to calculate the Moon's ecliptic latitude for.
 * @returns The Moon's ecliptic latitude in degrees.
 *
 */
export function getLunarEclipticLatitude(datetime: Date): number {
  // Get the true ecliptic longitude:
  const λt = getLunarTrueEclipticLongitude(datetime)

  // Get the corrected ecliptic longitude of the ascending node:
  const Ωcorr = getLunarCorrectedEclipticLongitudeOfTheAscendingNode(datetime)

  // Get the Moon's orbital inclination:
  const ι = radians(5.1453964)

  // Calculate the ecliptic latitude of the Moon (in degrees):
  const β = degrees(Math.asin(Math.sin(radians(λt - Ωcorr)) * Math.sin(ι)))

  return β
}

/*****************************************************************************************************************/

/**
 *
 * getLunarEclipticCoordinate()
 *
 * The ecliptic coordinates for the Moon are the angles between the ecliptic and
 * the current position of the Moon, as seen from the centre of the Earth,
 * corrected for the equation of center and the Moon's ecliptic longitude at
 * perigee at the epoch.
 *
 * @param datetime - The date to calculate the Moon's ecliptic coordinates for.
 * @returns The Moon's ecliptic coordinates in degrees.
 *
 */
export function getLunarEclipticCoordinate(datetime: Date): EclipticCoordinate {
  // Get the true ecliptic longitude:
  const λt = getLunarTrueEclipticLongitude(datetime)

  // Get the corrected ecliptic longitude of the ascending node:
  const Ωcorr = getLunarCorrectedEclipticLongitudeOfTheAscendingNode(datetime)

  // Get the Moon's orbital inclination:
  const ι = radians(5.1453964)

  // Calculate the ecliptic longitude of the Moon (in degrees):
  let λ =
    (Ωcorr +
      degrees(
        Math.atan2(Math.sin(radians(λt - Ωcorr)) * Math.cos(ι), Math.cos(radians(λt - Ωcorr)))
      )) %
    360

  // Correct for negative angles
  if (λ < 0) {
    λ += 360
  }

  // Calculate the ecliptic latitude of the Moon (in degrees):
  const β = degrees(Math.asin(Math.sin(radians(λt - Ωcorr)) * Math.sin(ι)))

  return { λ, β }
}

/*****************************************************************************************************************/

/**
 *
 * getLunarEquatorialCoordinate()
 *
 * The equatorial coordinates for the Moon are the angles between the equator and
 * the current position of the Moon, as seen from the centre of the Earth,
 * corrected for the equation of center and the Moon's ecliptic longitude at
 * perigee at the epoch.
 *
 * @param datetime - The date to calculate the Moon's equatorial coordinates for.
 * @returns The Moon's equatorial coordinates in degrees.
 *
 */
export function getLunarEquatorialCoordinate(datetime: Date): EquatorialCoordinate {
  // Get the ecliptic coordinates for the Moon:
  const { λ, β } = getLunarEclipticCoordinate(datetime)

  // Get the ecliptic obliquity:
  const ε = radians(getObliquityOfTheEcliptic(datetime))

  // Calculate the right ascension of the Moon:
  let ra = degrees(
    Math.atan2(
      Math.sin(radians(λ)) * Math.cos(ε) - Math.tan(radians(β)) * Math.sin(ε),
      Math.cos(radians(λ))
    )
  )

  // Correct for negative angles, e.g., as the arc tangent is in the range (-180, 180], and the
  // right ascension is in the range [0, 360):
  if (ra < 0) {
    ra += 360
  }

  // Calculate the declination of the Moon:
  const dec = degrees(
    Math.asin(
      Math.sin(radians(β)) * Math.cos(ε) + Math.cos(radians(β)) * Math.sin(ε) * Math.sin(radians(λ))
    )
  )

  return {
    ra,
    dec
  }
}

/*****************************************************************************************************************/

/**
 *
 * getLunarElongation()
 *
 * The elongation of the Moon is the angle between the Sun and the Moon, as
 * seen from the reference observer Earth.
 *
 * @param datetime - The date to calculate the Moon's elongation for.
 * @returns The Moon's elongation in degrees.
 *
 */
export function getLunarElongation(datetime: Date): number {
  // Get the ecliptic coordinate:
  const { λ, β } = getLunarEclipticCoordinate(datetime)

  // Get the solar ecliptic longitude:
  const λS = getSolarEclipticLongitude(datetime)

  // Get the age of the Moon in degrees:
  let d = degrees(Math.acos(Math.cos(radians(λ - λS)) * Math.cos(radians(β)))) % 360

  if (d < 0) {
    d += 360
  }

  return d
}

/*****************************************************************************************************************/

/**
 *
 * getLunarAngularDiameter()
 *
 * The Moon's angular diameter is the distance between the Moon's centre and the Moon's limb.
 *
 * @param datetime - The date to calculate the Moon's angular diameter for.
 * @returns The Moon's angular diameter in degrees
 *
 */
export function getLunarAngularDiameter(
  datetime: Date,
  observer?: GeographicCoordinate & { elevation: number }
): number {
  if (!observer) {
    // The angular diameter is inversely proportional to the distance, e.g., it is ~0.5181° at the
    // semi-major axis of the Moon's orbit of 384,400 km:
    return (0.5181 * 3.844e8) / getLunarDistance(datetime)
  }

  const k = 2 * 0.272481

  // Get the distance to the Moon, and convert to AU:
  const Δ = getLunarDistance(datetime) / AU_IN_METERS

  // Get the lunar equatorial coordinates:
  const { ra, dec } = getLunarEquatorialCoordinate(datetime)

  // Get the hour angle of the Moon:
  const ha = getHourAngle(datetime, observer.longitude, ra)

  const π = 8.794 / Δ // in units of arcseconds

  // Get the parallax constants from the distance to the Moon:
  const sπ = Math.sin(radians(π / 3600)) // Convert arcseconds to radians

  // Earth radius:
  const R = earth.r

  const { sin: sδ, cos: cδ } = { sin: Math.sin(radians(dec)), cos: Math.cos(radians(dec)) }
  const { sin: sH, cos: cH } = { sin: Math.sin(radians(ha)), cos: Math.cos(radians(ha)) }

  const u = Math.atan(0.99664719 * Math.tan(radians(observer.latitude)))

  const ρsφ =
    0.99664719 * Math.sin(u) + (observer.elevation * Math.sin(radians(observer.latitude))) / R

  const ρcφ = Math.cos(u) + (observer.elevation * Math.cos(radians(observer.latitude))) / R

  const A = cδ * sH
  const B = cδ * cH - ρcφ * sπ
  const C = sδ - ρsφ * sπ

  const q = Math.sqrt(A ** 2 + B ** 2 + C ** 2)

  return degrees((k / q) * sπ)
}

/*****************************************************************************************************************/

/**
 *
 * getLunarDistance()
 *
 *
 * The distance to the Moon is the distance between the centre of the Earth
 * and the centre of the Moon, corrected for the equation of center and the
 * Moon's ecliptic longitude at perigee at the epoch, and for the evection and
 * the variation, e.g., the two greatest perturbations of the distance by the Sun.
 *
 * @param datetime - The date to calculate the distance to the Moon for.
 * @returns The distance to the Moon in metres.
 *
 */
export function getLunarDistance(datetime: Date): number {
  // Get the true anomaly:
  const ν = getLunarTrueAnomaly(datetime)

  // Get the F orbital paramater which applies corrections
  // due to the Moon's orbital eccentricity:
  const F = getFOrbitalParameter(ν, 0.0549)

  // Get the evection correction to the distance (in metres):
  const Ev = getLunarEvectionCorrectionToDistance(datetime)

  // Get the variation correction to the distance (in metres):
  const V = getLunarVariationCorrectionToDistance(datetime)

  return 3.844e8 / F + Ev + V
}

/*****************************************************************************************************************/

/**
 *
 * getLunarHorizontalParallax()
 *
 *
 * The horizontal parallax of the Moon is the angle (in degrees) subtended at the centre of the Moon
 * by the equatorial radius of the Earth, e.g., sin π = a / Δ, where a is the equatorial radius of
 * the Earth and Δ the geocentric distance of the Moon (Meeus, Astronomical Algorithms, 2nd ed.,
 * Chapter 47).
 *
 * @param datetime - The date to calculate the horizontal parallax of the Moon for.
 * @returns The horizontal parallax of the Moon (in degrees).
 *
 */
export function getLunarHorizontalParallax(datetime: Date): number {
  // Get the geocentric distance of the Moon (in metres):
  const Δ = getLunarDistance(datetime)

  // The angle subtended by the equatorial radius of the Earth at the distance of the Moon:
  return degrees(Math.asin(EARTH_RADIUS / Δ))
}

/*****************************************************************************************************************/

/**
 *
 * getLunarAge()
 *
 * The age of the Moon is calculated by ascertaining the number of degrees
 * the Moon has traversed in it's orbit, given that it takes the Moon
 * 29.5306 days to traverse a full 360° in one orbit cycle.
 *
 * @param date - The date to calculate the Moon's age for.
 * @returns The Moon's age in both degrees and days.
 *
 */
export function getLunarAge(date: Date): { A: number; age: number } {
  // Get the true ecliptic longitude:
  const λt = getLunarTrueEclipticLongitude(date)

  // Get the solar ecliptic longitude:
  const λ = getSolarEclipticLongitude(date)

  // Get the Moon's age in degrees:
  let A = (λt - λ) % 360

  // Correct for negative angles:
  if (A < 0) {
    A += 360
  }

  // Get the Moon's age in days by multiplying the age, A,
  // by the number of degrees traversed per day given that
  // the Moon orbits the Earth every 29.5306 days:
  const age = A * (29.5306 / 360)

  return {
    A,
    age
  }
}

/*****************************************************************************************************************/

/**
 *
 * getLunarPhaseAngle()
 *
 * The phase angle of the Moon is the angle subtended by the incident
 * light from the Sun as seen from the Earth's line of sight.
 *
 * @param datetime - The date to calculate the Moon's phase angle for.
 * @returns The Moon's phase angle in degrees.
 *
 */
export function getLunarPhaseAngle(datetime: Date): number {
  // Get the mean anomaly:
  const M = radians(getLunarMeanAnomaly(datetime))

  // Get the age of the Moon in degrees (elongation):
  const d = getLunarElongation(datetime)

  // Get the phase angle of the Moon in degrees:
  const PA =
    180 -
    d -
    0.1468 * ((1 - 0.0549 * Math.sin(M)) / (1 - 0.0167 * Math.sin(M))) * Math.sin(radians(d))

  return PA
}

/*****************************************************************************************************************/

/**
 *
 * getLunarIllimination()
 *
 * The total percentage illumination of the Moon as seen from Earth
 * (i.e., the visible portion of the Moon), not to be confused with
 * the total illumination of the Moon by the Sun which is always 50%.
 *
 * @param datetime - The date to calculate the Moon's phase angle for.
 * @returns The Moon's illumination as a percentage of the visible portion of the Moon as seen from Earth.
 *
 */
export function getLunarIllumination(datetime: Date): number {
  // Get the phase angle:
  const PA = getLunarPhaseAngle(datetime)

  // Get the total illuminated % fraction:
  return 50 * (1 + Math.cos(radians(PA)))
}

/*****************************************************************************************************************/

/**
 *
 * getLunarPhase()
 *
 * The phase of the Moon is the shape of the Moon's illuminated portion
 * as seen from the Earth.
 *
 * @param datetime - The date to calculate the Moon's phase for.
 * @returns The phase of the Moon.
 *
 */
export function getLunarPhase(datetime: Date): Phase {
  // Get the elongation of the Moon from the Sun, in degrees, in the range
  // [0, 360). This is 0° at New Moon, 90° at First Quarter, 180° at Full Moon
  // and 270° at Last Quarter:
  const { A } = getLunarAge(datetime)

  // The New and Full Moon are reported over a narrow window centred on the
  // exact syzygy (elongation 0° and 180° respectively). Both windows are
  // symmetric about the instant, so the moment of New Moon (and the hours
  // either side of it) reads as New rather than being misclassified as the
  // adjacent crescent, and Full is not skewed to one side:
  if (A < 5.47 || A >= 354.53) {
    return Phases.New
  }

  if (A < 67.5) {
    return Phases.WaxingCrescent
  }

  if (A < 112.5) {
    return Phases.FirstQuarter
  }

  if (A < 175) {
    return Phases.WaxingGibbous
  }

  if (A < 185) {
    return Phases.Full
  }

  if (A < 247.5) {
    return Phases.WaningGibbous
  }

  if (A < 292.5) {
    return Phases.LastQuarter
  }

  return Phases.WaningCrescent
}

/*****************************************************************************************************************/

/**
 *
 * getBrownLunationNumber()
 *
 * The Brown Lunation Number (BLN), per Ernest William Brown's lunar theory introduced
 * in the American Ephemeris and Nautical Almanac., defining Lunation 1st as the first
 * new moon of 1923 at approximately 02:41 UTC, January 17, 1923.
 *
 * Represents the number of Lunar synodic months since Lunation 1st.
 *
 */
export function getLunarBrownLunationNumber(datetime: Date): number {
  // Get the Julian date:
  const JD = getJulianDate(datetime)

  // The lunation begins at its New Moon, and so the number of whole synodic months since Lunation
  // 1st is rounded down, e.g., the lunation does not advance until the next New Moon:
  return Math.floor((JD - LUNATION_BASE_JULIAN_DAY) / LUNAR_SYNODIC_MONTH) + 1
}

/*****************************************************************************************************************/

// This is an exported helper function for determining if the Moon is new, this is
// useful for determining if a solar eclipse is possible, as a solar eclipse can
// only occur during a new Moon:

/**
 *
 * isNewMoon()
 *
 * @param datetime - The date to determine if the Moon is new for.
 * @returns true if the Moon is new, false otherwise.
 *
 */
export function isNewMoon(datetime: Date): boolean {
  return getLunarPhase(datetime) === 'New'
}

/*****************************************************************************************************************/

/**
 *
 * getNextNewMoon()
 *
 * @param datetime - The date to determine the next new Moon for.
 * @returns The date of the next new Moon.
 */
export function getNextNewMoon(datetime: Date): Date {
  // The search begins at the datetime given, and not at the midnight before it: the midnight of
  // the host system is not the midnight of UTC, and so the search would begin at an instant that
  // depends on where the host is, and it would resolve a new Moon that has already passed earlier
  // on the same day as the one that follows it:
  let date = new Date(datetime)

  // The maximum number of days in a synodic month is 29, so if we increment the
  // date by 1 hour until we reach a new Moon, we will eventually reach
  // a new Moon within 29 days (~696 iterations):
  while (!isNewMoon(date)) {
    // Increment the date by 1 hour:
    date = new Date(date.getTime() + 60 * 60 * 1000)
  }

  // The new Moon is the conjunction of the Moon and the Sun in ecliptic longitude, e.g., where
  // the difference of their longitudes is zero, and so it is resolved by Newton's method from the
  // hour at which the Moon first reads as new, as the difference advances at the mean rate of
  // ~12.19° per day, which converges within a few iterations:
  let time = date.getTime()

  for (let i = 0; i < 10; i++) {
    const at = new Date(time)

    // The difference of the ecliptic longitudes of the Moon and the Sun, within [-180°, 180°):
    const Δλ =
      ((((getLunarEclipticLongitude(at) - getSolarEclipticLongitude(at)) % 360) + 540) % 360) - 180

    time -= (Δλ / (360 / LUNAR_SYNODIC_MONTH)) * 24 * 60 * 60 * 1000

    if (Math.abs(Δλ) < 1e-7) break
  }

  const newMoon = new Date(time)

  // The Moon reads as new over a window of ~22 hours centred on the syzygy, and so the datetime
  // given may lie within it but beyond the syzygy itself, e.g., the new Moon resolved from it has
  // already passed. The search resumes two days on, which clears the remainder of that window, for
  // the new Moon that follows it:
  if (newMoon <= datetime) {
    return getNextNewMoon(new Date(newMoon.getTime() + 2 * 24 * 60 * 60 * 1000))
  }

  return newMoon
}

/*****************************************************************************************************************/

// This is an exported helper function for determining if the Moon is full, this is
// useful for determining if a lunar eclipse is possible, as a lunar eclipse can
// only occur during a full Moon:

/**
 *
 * isFullMoon()
 *
 * @param datetime - The date to determine if the Moon is full for.
 * @returns true if the Moon is full, false otherwise.
 *
 */
export function isFullMoon(datetime: Date): boolean {
  return getLunarPhase(datetime) === 'Full'
}

/*****************************************************************************************************************/

/**
 *
 * getNextFullMoon()
 *
 * @param datetime - The date to determine the next full Moon for.
 * @returns The date of the next full Moon.
 */
export function getNextFullMoon(datetime: Date): Date {
  // The search begins at the datetime given, and not at the midnight before it: the midnight of
  // the host system is not the midnight of UTC, and so the search would begin at an instant that
  // depends on where the host is, and it would resolve a full Moon that has already passed earlier
  // on the same day as the one that follows it:
  let date = new Date(datetime)

  // The maximum number of days in a synodic month is 29, so if we increment the
  // date by 1 hour until we reach a full Moon, we will eventually reach
  // a full Moon within 29 days (~696 iterations):
  while (!isFullMoon(date)) {
    // Increment the date by 1 hour:
    date = new Date(date.getTime() + 60 * 60 * 1000)
  }

  // The full Moon is the opposition of the Moon and the Sun in ecliptic longitude, e.g., where
  // the difference of their longitudes is 180°, and so it is resolved by Newton's method from the
  // hour at which the Moon first reads as full, as the difference advances at the mean rate of
  // ~12.19° per day, which converges within a few iterations:
  let time = date.getTime()

  for (let i = 0; i < 10; i++) {
    const at = new Date(time)

    // The difference of the ecliptic longitudes of the Moon and the Sun from 180°, within
    // [-180°, 180°):
    const Δλ =
      ((((getLunarEclipticLongitude(at) - getSolarEclipticLongitude(at) - 180) % 360) + 540) %
        360) -
      180

    time -= (Δλ / (360 / LUNAR_SYNODIC_MONTH)) * 24 * 60 * 60 * 1000

    if (Math.abs(Δλ) < 1e-7) break
  }

  const fullMoon = new Date(time)

  // The Moon reads as full over a window of ~20 hours centred on the syzygy, and so the datetime
  // given may lie within it but beyond the syzygy itself, e.g., the full Moon resolved from it has
  // already passed. The search resumes two days on, which clears the remainder of that window, for
  // the full Moon that follows it:
  if (fullMoon <= datetime) {
    return getNextFullMoon(new Date(fullMoon.getTime() + 2 * 24 * 60 * 60 * 1000))
  }

  return fullMoon
}

/*****************************************************************************************************************/

/**
 *
 * isBlueMoon()
 *
 * A Blue Moon is a full Moon that occurs twice in a single calendar month.
 *
 * I appreciate that the term "Blue Moon" is a colloquial term and that it
 * is not an astronomical term, but it is a term that is widely used and
 * understood by the general public. The term "Blue Moon" is also used to
 * describe the third full Moon in a season that has four full Moons.
 *
 * @param datetime - The date to determine if the Moon is a Blue Moon for.
 * @returns true if the Moon is a Blue Moon, false otherwise.
 */
export function isBlueMoon(datetime: Date): boolean {
  // If the Moon is full and it is the second full Moon in a calendar month,
  // then it is considered a Blue Moon. However, it is impossible to have a
  // Blue Moon on any other days except the 29th, 30th, or 31st of a given month,
  // as the synodic month is 29.530588853 days long.
  //
  // N.B. The calendar month is the month of UTC, and not the month of the host system: the day of
  // the month of the host is not the day of the month of UTC, and so the same instant would be a
  // Blue Moon on a host in one timezone and not on a host in another:
  const today = datetime.getUTCDate()

  // Calculate the fraction of the current day, in milliseconds, of the synodic month:
  const f = (LUNAR_SYNODIC_MONTH - 29) * 24 * 60 * 60 * 1000

  const ms =
    datetime.getUTCHours() * 60 * 60 * 1000 +
    datetime.getUTCMinutes() * 60 * 1000 +
    datetime.getUTCSeconds() * 1000 +
    datetime.getUTCMilliseconds()

  // If the time on the current day is less than the fraction of the day of the synodic month,
  // then the Moon is not a Blue Moon or if the day is not the 29th, 30th, or 31st:
  if ((today !== 29 && today !== 30 && today !== 31) || (today === 29 && ms < f)) {
    return false
  }

  // Is the Moon full?
  if (!isFullMoon(datetime)) {
    return false
  }

  // The full Moon is the instant of the opposition, and not the window over which the Moon reads as
  // full, and so it is a Blue Moon only if that instant falls within the calendar month (of UTC):
  const opposition = getNextFullMoon(new Date(datetime.getTime() - 2 * 24 * 60 * 60 * 1000))

  if (opposition.getUTCMonth() !== datetime.getUTCMonth()) {
    return false
  }

  // Get the first full Moon of the calendar month (of UTC):
  const first = getNextFullMoon(
    new Date(Date.UTC(datetime.getUTCFullYear(), datetime.getUTCMonth(), 1, 0, 0, 0, 0))
  )

  // The Moon is a Blue Moon only if it is the second full Moon of the calendar month, e.g., the
  // first full Moon of the month fell in the same month and at least half a synodic month earlier:
  return (
    first.getUTCMonth() === datetime.getUTCMonth() &&
    datetime.getTime() - first.getTime() > (LUNAR_SYNODIC_MONTH / 2) * 24 * 60 * 60 * 1000
  )
}

/*****************************************************************************************************************/

// The geometric altitude of the centre of the Moon (in degrees), e.g., the geocentric altitude the
// standard almanac convention of rise and set is stated against, which is not corrected for refraction.
//
// N.B. The altitude is resolved from the apparent hour angle of the Moon, e.g., taken against the
// apparent sidereal time, as the geometric altitude of the Sun is, and so the equatorial coordinate of
// the Moon, which is referred to the mean equator and equinox of the date, is first rotated by the
// nutation to the true equator and equinox of the date:
const getLunarGeometricAltitude = (datetime: Date, observer: GeographicCoordinate): number => {
  const target = getLunarEquatorialCoordinate(datetime)

  // Get the correction to the equatorial coordinate of the Moon for the nutation:
  const correction = getCorrectionToEquatorialForNutation(datetime, target)

  // Get the apparent hour angle of the Moon (in radians):
  const ha = radians(getApparentHourAngle(datetime, observer.longitude, target.ra + correction.ra))

  const φ = radians(observer.latitude)

  const δ = radians(target.dec + correction.dec)

  return degrees(Math.asin(Math.sin(φ) * Math.sin(δ) + Math.cos(φ) * Math.cos(δ) * Math.cos(ha)))
}

/*****************************************************************************************************************/

// The crossing of the geometric altitude of the Moon through the standard almanac altitude of rise
// and set within the given date, with the day taken in UTC, stepped through ten minutes at a time,
// as the Moon rises and sets ~50 minutes later each day, and so not about a meridian transit of a
// near constant time of day as the Sun does, and resolved by a bisection within the step it is found
// in, within which the altitude is monotonic:
const getLunarHorizonCrossing = (
  datetime: Date,
  observer: GeographicCoordinate,
  rise: boolean
): Date | null => {
  // The start of the given date, taking the day boundary in UTC so as to be independent of the
  // timezone of the host system:
  const start = Date.UTC(datetime.getUTCFullYear(), datetime.getUTCMonth(), datetime.getUTCDate())

  // A datetime that is not a valid date has no day to resolve the crossing within:
  if (!Number.isFinite(start)) {
    return null
  }

  // The altitude of the Moon above the altitude of the crossing, e.g., the standard almanac altitude
  // of h0 = 0.7275π - 34', where π is the horizontal parallax of the Moon and 0.2725π its semidiameter
  // (Meeus, Astronomical Algorithms, 2nd ed., Chapter 15), depressed below the astronomical horizon
  // by the elevation of the observer:
  const altitude = (when: number): number =>
    getLunarGeometricAltitude(new Date(when), observer) -
    (0.7275 * getLunarHorizontalParallax(new Date(when)) -
      LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET -
      getLocalHorizon(observer.elevation ?? 0))

  let previous = altitude(start)

  for (let step = start; step < start + 86400000; step += 600000) {
    const current = altitude(step + 600000)

    // The end of the step at which the Moon is below the altitude of the crossing, e.g., the start
    // of the step for the rise, and its end for the set:
    let below = rise ? step : step + 600000

    let above = rise ? step + 600000 : step

    // The Moon does not cross the horizon within a step it stays above or below the horizon for. An
    // altitude that is not a number fails both conditions, and so does not resolve to a crossing:
    if ((rise ? previous : current) < 0 && (rise ? current : previous) >= 0) {
      while (Math.abs(above - below) > 100) {
        const middle = (above + below) / 2

        if (altitude(middle) < 0) {
          below = middle
        } else {
          above = middle
        }
      }

      return new Date((above + below) / 2)
    }

    previous = current
  }

  return null
}

/*****************************************************************************************************************/

/**
 *
 * getMoonrise()
 *
 * The moonrise is the instant at which the upper limb of the Moon appears to touch the horizon as
 * it rises, e.g., the standard almanac convention at which the geometric altitude of the centre
 * of the Moon reaches the standard altitude of 0.7275π - 34', which carries the horizontal parallax
 * π and the semidiameter of the Moon and the standard refraction at the horizon, and which is
 * depressed below the astronomical horizon by the elevation of the observer.
 *
 * N.B. The Moon rises ~50 minutes later each day, and so there is a day in each lunar month on
 * which it does not rise at all.
 *
 * @param datetime - The date to resolve the moonrise for, with the day taken in UTC.
 * @param observer - The geographic coordinate of the observer.
 * @returns The moonrise of the given date for the observer, or null where the Moon does not cross
 * the horizon as it rises on the given date, e.g., on the day of the lunar month on which it does
 * not rise, or for an observer for whom the Moon stays above or below the horizon.
 *
 */
export function getMoonrise(datetime: Date, observer: GeographicCoordinate): Date | null {
  return getLunarHorizonCrossing(datetime, observer, true)
}

/*****************************************************************************************************************/

/**
 *
 * getMoonset()
 *
 * The moonset is the instant at which the upper limb of the Moon appears to touch the horizon as
 * it sets, e.g., the standard almanac convention at which the geometric altitude of the centre
 * of the Moon reaches the standard altitude of 0.7275π - 34', which carries the horizontal parallax
 * π and the semidiameter of the Moon and the standard refraction at the horizon, and which is
 * depressed below the astronomical horizon by the elevation of the observer.
 *
 * N.B. The Moon sets ~50 minutes later each day, and so there is a day in each lunar month on
 * which it does not set at all.
 *
 * @param datetime - The date to resolve the moonset for, with the day taken in UTC.
 * @param observer - The geographic coordinate of the observer.
 * @returns The moonset of the given date for the observer, or null where the Moon does not cross
 * the horizon as it sets on the given date, e.g., on the day of the lunar month on which it does
 * not set, or for an observer for whom the Moon stays above or below the horizon.
 *
 */
export function getMoonset(datetime: Date, observer: GeographicCoordinate): Date | null {
  return getLunarHorizonCrossing(datetime, observer, false)
}

/*****************************************************************************************************************/
