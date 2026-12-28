/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/sun
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { getApparentHourAngle } from './astrometry'

import type {
  CartesianCoordinate,
  EclipticCoordinate,
  EquatorialCoordinate,
  GeographicCoordinate
} from './common'

import { AU_IN_METERS, c, MEAN_OBLIQUITY_OF_THE_ECLIPTIC_AT_J2000 } from './constants'

import { convertEclipticToEquatorial, convertEquatorialToCartesian } from './coordinates'

import { B, getEccentricityOfOrbit, L, R } from './earth'

import { getObliquityOfTheEcliptic } from './ecliptic'

import {
  getJulianDate,
  getNumberOfCenturiesSinceJ2000,
  getNumberOfMillenniaSinceJ2000,
  getTerrestrialTime
} from './epoch'

import { doDotProduct, getRotatedCartesianCoordinate, getRotationMatrix } from './maths'

import { getNutation } from './nutation'

import { getLocalHorizon } from './observer'

import { getFOrbitalParameter } from './orbit'

import {
  getPlanetaryHeliocentricDistance,
  getPlanetaryHeliocentricEclipticLatitude,
  getPlanetaryHeliocentricEclipticLongitude,
  jupiter,
  neptune,
  saturn,
  uranus
} from './planets'

import { getPrecessionAngles } from './precession'

import {
  convertRadiansToDegrees as degrees,
  getNormalizedAzimuthalDegree,
  convertDegreesToRadians as radians
} from './utilities'

import { calculateB, calculateL, calculateR } from './vsop87'

/*****************************************************************************************************************/

export const SOLAR_TROPICAL_YEAR = 365.242189 as const

/*****************************************************************************************************************/

/**
 *
 * getSolarMeanAnomaly()
 *
 * The Sun's mean anomaly is the angle between perigee and the Sun's current position.
 *
 * @param datetime - The date to calculate the Sun's mean anomaly for.
 * @returns The Sun's mean anomaly at the given date.
 *
 */
export function getSolarMeanAnomaly(datetime: Date): number {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date, e.g., ~69 seconds ahead of the civil time, over which the mean anomaly
  // advances by ~2.8 arcseconds:
  const tt = getTerrestrialTime(datetime)

  // Calculate the number of centuries since J2000.0:
  const T = getNumberOfCenturiesSinceJ2000(tt)

  // Get the Sun's mean anomaly at the current epoch relative to J2000:
  let M = (357.52911 + 35999.05029 * T - 0.0001537 * T ** 2) % 360

  if (M < 0) {
    M += 360
  }

  return M
}

/*****************************************************************************************************************/

/**
 *
 * getSolarEquationOfCenter()
 *
 * The equation of center is the difference between the mean geometric longitude
 * and the mean anomaly.
 *
 * @param datetime - The date to calculate the Sun's equation of center for.
 * @returns The Sun's equation of center at the given date.
 */
export function getSolarEquationOfCenter(datetime: Date): number {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date:
  const tt = getTerrestrialTime(datetime)

  // Calculate the number of centuries since J2000.0:
  const T = getNumberOfCenturiesSinceJ2000(tt)

  // Get the mean anomaly:
  const M = getSolarMeanAnomaly(datetime)

  // Calculate the equation of center:
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T ** 2) * Math.sin(radians(M)) +
    (0.019993 - 0.000101 * T) * Math.sin(radians(2 * M)) +
    0.000289 * Math.sin(radians(3 * M))

  return C
}

/*****************************************************************************************************************/

/**
 *
 * getSolarMeanGeometricLongitude()
 *
 * The mean geometric longitude for the Sun is the angle between the perihelion
 * and the current position of the Sun, as seen from the centre of the Earth.
 *
 * @param datetime - The date to calculate the Sun's true geometric longitude for.
 * @returns The Sun's true geometric longitude at the given date.
 *
 */
export function getSolarMeanGeometricLongitude(datetime: Date): number {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date:
  const tt = getTerrestrialTime(datetime)

  // Calculate the number of centuries since J2000.0:
  const T = getNumberOfCenturiesSinceJ2000(tt)

  // Calculate the mean geometric longitude:
  let L = (280.46646 + 36000.76983 * T + 0.0003032 * T ** 2) % 360

  // Correct for negative angles
  if (L < 0) {
    L += 360
  }

  return L
}

/*****************************************************************************************************************/

/**
 *
 * getSolarTrueAnomaly()
 *
 * The true anomaly for the Sun is the angle between the perihelion and the
 * current position of the Sun, as seen from the centre of the Earth, corrected
 * for the equation of center.
 *
 * @param datetime - The date to calculate the Sun's true anomaly for.
 * @returns The Sun's true anomaly at the given date.
 *
 */
export function getSolarTrueAnomaly(datetime: Date): number {
  // Get the mean anomaly:
  const M = getSolarMeanAnomaly(datetime)

  // Get the equation of center:
  const C = getSolarEquationOfCenter(datetime)

  // Correct the mean anomaly for the equation of center:
  return (M + C) % 360
}

/*****************************************************************************************************************/

/**
 *
 * getSolarTrueGeometricLongitude()
 *
 * The true geometric longitude for the Sun is the angle between the perihelion
 * and the current position of the Sun, as seen from the centre of the Earth,
 * corrected for the equation of center.
 *
 * @param datetime - The date to calculate the Sun's true geometric longitude for.
 * @returns The Sun's true geometric longitude at the given date.
 *
 */
export function getSolarTrueGeometricLongitude(datetime: Date): number {
  // Get the mean geometric longitude:
  const L = getSolarMeanGeometricLongitude(datetime)

  // Get the equation of center:
  const C = getSolarEquationOfCenter(datetime)

  // Correct the mean geometric longitude for the equation of center:
  return (L + C) % 360
}

/*****************************************************************************************************************/

/**
 *
 * getSolarEclipticLongitude()
 *
 * The ecliptic longitude for the Sun is the angle between the perigee and
 * the current position of the Sun, as seen from the centre of the Earth,
 * corrected for the equation of center and the Sun's ecliptic longitude at
 * perigee at the date.
 *
 * @param datetime - The date to calculate the Sun's ecliptic longitude for.
 * @returns The Sun's ecliptic longitude at the given date.
 *
 */
export function getSolarEclipticLongitude(datetime: Date): number {
  // The series is referred to Terrestrial Time, e.g., the Julian Ephemeris Day of Meeus, and so it is resolved at
  // the Terrestrial Time of the given date:
  const tt = getTerrestrialTime(datetime)

  // Calculate the number of centuries since J2000.0:
  const T = getNumberOfCenturiesSinceJ2000(tt)

  // Get the true anomaly:
  const ν = getSolarTrueAnomaly(datetime)

  // Get the Sun's ecliptic longitude at perigee, referred to the mean equinox of the date, e.g., the Earth's
  // longitude of perihelion plus 180°, which advances by ~1.72° per century (Meeus, Table 31.A):
  const ϖ = 282.937348 + 1.7195269 * T + 0.00045962 * T ** 2

  // Correct the true anomaly with the Sun's ecliptic longitude at perigee at the date:
  let λ = (ν + ϖ) % 360

  // Correct for negative angles
  if (λ < 0) {
    λ += 360
  }

  return λ
}

/*****************************************************************************************************************/

/**
 *
 * getSolarGeometricEclipticCoordinate()
 *
 * The geometric ecliptic coordinates of the Sun are the Sun's position as seen from the centre of
 * the Earth, referred to the mean ecliptic and equinox of the date, e.g., the place of the Sun
 * before the corrections for the nutation and for the aberration of light are applied.
 *
 * @param datetime - The date to calculate the Sun's geometric ecliptic coordinates for.
 * @returns The Sun's geometric ecliptic coordinates at the given date.
 */
export function getSolarGeometricEclipticCoordinate(datetime: Date): EclipticCoordinate & {
  R: number
} {
  // The ephemeris of the Sun is referred to Terrestrial Time, and so the coordinate is resolved
  // at the Terrestrial Time of the given date, e.g., ~69 seconds ahead of the civil time, over
  // which the Sun moves ~2.8 arcseconds in longitude:
  const tt = getTerrestrialTime(datetime)

  // Get the number of centuries since J2000.0:
  const T = getNumberOfCenturiesSinceJ2000(tt)

  // Get the Julian millenia since J2000.0:
  const τ = T / 10

  // Calculate the VSOP87 terms for the Earth's heliocentric ecliptic coordinates
  // (l and b in degrees, and r in metres):
  const [l, b, r] = [calculateL(τ, L) % 360, calculateB(τ, B) % 360, calculateR(τ, R)]

  // The Sun's ecliptic longitude is just the anti-podal angle of the mean longitude:
  let λ = l + 180

  // N.B. The Sun's longitude ⨀ and latitude β obtained thus far are referred to
  // the mean dynamical ecliptic and equinox of the date defined by the VSOP planetary
  // theory of P. Bretagnon. This reference frame differs slightly from the standard
  // FK5 system. The FK5 system is a dynamical system that is fixed with respect to
  // the mean equator and equinox of J2000.0. The FK5 system is the standard reference
  // frame for the equatorial coordinates of celestial objects.

  // FK5 correction to the latitude (in degrees):
  const λp = λ - 1.397 * T - 0.00031 * T ** 2
  const Δβ = 1.08778e-5 * (Math.cos(radians(λp)) - Math.sin(radians(λp)))

  // FK5 correction to the longitude (in degrees):
  λ -= 2.50833e-5

  if (λ < 0) {
    λ += 360
  }

  return {
    λ: λ % 360,
    β: Δβ - b,
    R: r
  }
}

/*****************************************************************************************************************/

/**
 *
 * getGeometricSolarVector()
 *
 * The geometric position of the Sun from the centre of the Earth, referred to the mean equator and equinox of
 * J2000.0, e.g., the geometric ecliptic coordinate of the Sun of the VSOP87 theory, rotated by the mean obliquity
 * of the ecliptic of the date into the mean equator and equinox of the date, and carried back to J2000.0 by the
 * transpose of the precession matrix of IAU 2006, R3(ζ)·R2(−θ)·R3(z), which refers both the precession of the
 * equator and the precession of the ecliptic back to J2000.0.
 *
 * @param datetime - The date to resolve the position of the Sun for.
 * @returns The geocentric position of the Sun (in astronomical units).
 *
 */
export function getGeometricSolarVector(datetime: Date): Required<CartesianCoordinate> {
  // Get the geometric ecliptic coordinate of the Sun, referred to the mean ecliptic and equinox of the date:
  const sun = getSolarGeometricEclipticCoordinate(datetime)

  // Get the equatorial precession angles of IAU 2006 (in degrees):
  const { ζ, z, θ } = getPrecessionAngles(datetime)

  // The unit vector of the Sun in the frame of the mean ecliptic and equinox of the date, e.g., the spherical to
  // cartesian conversion of the ecliptic coordinate, which is that of the equatorial coordinate with the longitude
  // and latitude in place of the right ascension and declination:
  const ecliptic = convertEquatorialToCartesian({ ra: sun.λ, dec: sun.β })

  // The unit vector of the Sun, rotated from the mean ecliptic of the date into the mean equator and equinox of
  // the date, e.g., by the passive rotation of the frame about the x axis by the negative of the mean obliquity of
  // the ecliptic of the date:
  const mean = getRotatedCartesianCoordinate(
    getRotationMatrix('x', -getObliquityOfTheEcliptic(datetime)),
    ecliptic
  )

  // The unit vector of the Sun, carried from the mean equator and equinox of the date back to the mean equator and
  // equinox of J2000.0 by the transpose of the precession matrix of IAU 2006:
  const unit = getRotatedCartesianCoordinate(
    getRotationMatrix('z', ζ),
    getRotatedCartesianCoordinate(
      getRotationMatrix('y', -θ),
      getRotatedCartesianCoordinate(getRotationMatrix('z', z), mean)
    )
  )

  // Get the distance of the Sun from the Earth (in astronomical units):
  const d = sun.R / AU_IN_METERS

  return { x: d * unit.x, y: d * unit.y, z: d * unit.z }
}

/*****************************************************************************************************************/

/**
 *
 * getBarycentricSolarVector()
 *
 * The position of the Sun about the barycentre of the Solar System, referred to the mean equator and equinox of
 * J2000.0, e.g., the reflex of the heliocentric positions of the giant planets, weighted by the ratio of the mass
 * of each to the mass of the Sun, which displaces the Sun by up to ~0.01 astronomical units, and moves it at up to
 * ~16 metres per second, as eraEpv00 of the IAU Standards of Fundamental Astronomy (SOFA) resolves the barycentric
 * place of the Earth from its heliocentric place.
 *
 * N.B. The terrestrial planets displace the Sun by less than a thousandth of the giant planets, and so they are
 * neglected.
 *
 * @param datetime - The date to resolve the position of the Sun for.
 * @returns The barycentric position of the Sun (in astronomical units).
 *
 */
export function getBarycentricSolarVector(datetime: Date): Required<CartesianCoordinate> {
  // The ratio of the mass of the Sun to the mass of the Earth, e.g., the masses of the planets are given relative
  // to the Earth:
  const SUN_TO_EARTH_MASS_RATIO = 332946.0487

  // The mean obliquity of the ecliptic at J2000.0 of IAU 2006, e.g., the elements of the planets are referred to
  // the ecliptic and equinox of J2000.0 (in degrees):
  const ε = MEAN_OBLIQUITY_OF_THE_ECLIPTIC_AT_J2000

  const giants = [jupiter, saturn, uranus, neptune]

  // The sum of the ratios of the masses of the giant planets to the mass of the Sun:
  const M = giants.reduce((sum, planet) => sum + planet.m / SUN_TO_EARTH_MASS_RATIO, 0)

  const position = { x: 0, y: 0, z: 0 }

  for (const planet of giants) {
    const μ = planet.m / SUN_TO_EARTH_MASS_RATIO

    // The heliocentric position of the planet, referred to the ecliptic and equinox of J2000.0:
    const r = getPlanetaryHeliocentricDistance(datetime, planet)

    const ecliptic = convertEquatorialToCartesian({
      ra: getPlanetaryHeliocentricEclipticLongitude(datetime, planet),
      dec: getPlanetaryHeliocentricEclipticLatitude(datetime, planet)
    })

    // The heliocentric position of the planet, rotated into the mean equator and equinox of J2000.0:
    const equatorial = getRotatedCartesianCoordinate(getRotationMatrix('x', -ε), ecliptic)

    // The Sun is displaced from the barycentre opposite to the planet, by the ratio of the masses:
    position.x -= (μ / (1 + M)) * r * equatorial.x
    position.y -= (μ / (1 + M)) * r * equatorial.y
    position.z -= (μ / (1 + M)) * r * equatorial.z
  }

  return position
}

/*****************************************************************************************************************/

/**
 *
 * getSolarEclipticCoordinate()
 *
 * The ecliptic coordinates of the Sun are the Sun's position in the sky as seen
 * from the centre of the Earth, corrected for the equation of center and the Sun's
 * ecliptic longitude at perigee at the epoch.
 *
 * @param datetime - The date to calculate the Sun's ecliptic coordinates for.
 * @returns The Sun's ecliptic coordinates at the given date, with the longitude within [0°, 360°).
 */
export function getSolarEclipticCoordinate(datetime: Date): EclipticCoordinate & {
  R: number
} {
  // Get the geometric ecliptic coordinates of the Sun, referred to the mean ecliptic and equinox
  // of the date (λ and β in degrees, and R in metres):
  const { λ: λ0, β, R: r } = getSolarGeometricEclipticCoordinate(datetime)

  let λ = λ0

  // Get the Julian millenia since J2000.0, at the Terrestrial Time of the given date, as the
  // ephemeris of the Sun is:
  const τ = getNumberOfMillenniaSinceJ2000(getTerrestrialTime(datetime))

  // Radial distance of the Sun from the Earth (in AU):
  const RO = r / AU_IN_METERS

  // Daily variation in the longitude (in arcseconds), for the geocentric
  // longitude of the Sun in a fixed reference frame:
  //
  // N.B. The terms in 7.311, 0.305 and 0.010 are multiplied by τ, those in 0.309, 0.021 and 0.004 by τ², and
  // that in 0.01 by τ³ (Meeus, Astronomical Algorithms, 2nd edition, Chapter 25, p. 168), e.g., they are secular
  // terms that vanish at J2000.0, and that carry no more than ~0.8 arcseconds per day a century from it:
  const Δλ =
    3548.193 +
    118.568 * Math.sin(radians(87.5287 + 359993.7286 * τ)) +
    2.476 * Math.sin(radians(85.0561 + 719987.4571 * τ)) +
    1.376 * Math.sin(radians(27.8502 + 4452671.1152 * τ)) +
    0.119 * Math.sin(radians(73.1375 + 450368.8564 * τ)) +
    0.114 * Math.sin(radians(337.2264 + 329644.6718 * τ)) +
    0.086 * Math.sin(radians(222.54 + 659289.3436 * τ)) +
    0.078 * Math.sin(radians(162.8136 + 9224659.7915 * τ)) +
    0.054 * Math.sin(radians(82.5823 + 1079981.1857 * τ)) +
    0.052 * Math.sin(radians(171.5189 + 225184.4282 * τ)) +
    0.034 * Math.sin(radians(30.3214 + 4092677.3866 * τ)) +
    0.033 * Math.sin(radians(119.8105 + 337181.4711 * τ)) +
    0.023 * Math.sin(radians(247.5418 + 299295.6151 * τ)) +
    0.023 * Math.sin(radians(325.1526 + 315559.556 * τ)) +
    0.021 * Math.sin(radians(155.1241 + 675553.2846 * τ)) +
    7.311 * τ * Math.sin(radians(333.4515 + 359993.7286 * τ)) +
    0.305 * τ * Math.sin(radians(330.9814 + 719987.4571 * τ)) +
    0.01 * τ * Math.sin(radians(328.517 + 1079981.1857 * τ)) +
    0.309 * τ ** 2 * Math.sin(radians(241.4518 + 359993.7286 * τ)) +
    0.021 * τ ** 2 * Math.sin(radians(205.0482 + 719987.4571 * τ)) +
    0.004 * τ ** 2 * Math.sin(radians(297.861 + 4452671.1152 * τ)) +
    0.01 * τ ** 3 * Math.sin(radians(154.7066 + 359993.7286 * τ))

  // Get the nutation in longitude (in degrees):
  //
  // N.B. The nutation is resolved at the Terrestrial Time of the given date by the nutation module itself:
  const { Δψ } = getNutation(datetime)

  // Correction for the nutation in longitude, e.g., the displacement of the true equinox the
  // longitude is referred to from the mean equinox of the date (in degrees):
  λ += Δψ

  // Correction for the aberration of light, e.g., the displacement of the apparent place of the
  // Sun towards the Earth from its geometric place, of ~20.5 arcseconds, resolved from the daily
  // variation of the longitude and the radial distance so as to carry the eccentricity of the
  // orbit, rather than taken as the constant of aberration:
  λ += (-0.005775518 * RO * Δλ) / 3600

  return {
    // N.B. The nutation in longitude and the aberration of light can carry a geometric longitude just past 0°
    // back across it, e.g., in the minutes before the March equinox, and so the sum is normalised to [0°, 360°):
    λ: getNormalizedAzimuthalDegree(λ),
    β,
    R: r
  }
}

/*****************************************************************************************************************/

/**
 *
 * getSolarEquatorialCoordinate()
 *
 * The equatorial coordinate of the Sun is the standard equatorial coordinate
 * of the Sun, as seen from the centre of the Earth, corrected for the equation
 * of center and the Sun's ecliptic longitude at perigee at the epoch.
 *
 * @param datetime - The date to calculate the Sun's equatorial coordinate for.
 * @returns The Sun's equatorial coordinate at the given date.
 *
 */
export function getSolarEquatorialCoordinate(datetime: Date): EquatorialCoordinate {
  // Get the ecliptic coordinates of the Sun:
  // The latitude, β, term is close to zero for the Sun, so we can largely ignore it by refactoring
  // the standard equations for the conversion between ecliptic and equatorial
  // coordinates.
  return convertEclipticToEquatorial(datetime, getSolarEclipticCoordinate(datetime))
}

/*****************************************************************************************************************/

/**
 *
 * getEclipticPlane()
 *
 * @param date - The date to calculate the ecliptic plane for.
 * @returns The ecliptic plane at the given date.
 *
 */
export function getEclipticPlane(date: Date): EquatorialCoordinate[] {
  const ecliptic = [] as EquatorialCoordinate[]

  // Get the current year start date, deriving the year boundary in UTC so as to be independent of
  // the timezone of the host system:
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1, 0, 0, 0, 0))

  // Get the current year end date:
  const end = new Date(Date.UTC(date.getUTCFullYear() + 1, 0, 1, 0, 0, 0, 0))

  // Loop over all days between the start and end dates, taking a copy of the start date so as to
  // not modify it:
  for (const day = new Date(start.getTime()); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
    ecliptic.push(getSolarEquatorialCoordinate(day))
  }

  return ecliptic
}

/*****************************************************************************************************************/

/**
 *
 * getSolarAngularDiameter()
 *
 * The Sun's angular diameter is the distance between the Sun's centre and the Sun's limb.
 *
 * @param datetime - The date to calculate the Sun's angular diameter for.
 * @returns The Sun's angular diameter in degrees
 *
 */
export function getSolarAngularDiameter(datetime: Date): number {
  // Get the true anomaly:
  const ν = getSolarTrueAnomaly(datetime)

  // Get the F orbital paramater which applies corrections
  // due to the Sun's orbital eccentricity:
  const F = getFOrbitalParameter(ν, 0.016708)

  return 0.533128 * F
}

/*****************************************************************************************************************/

/**
 *
 * getSolarDistance()
 *
 * @param datetime - The date to calculate the distance to the Sun for.
 * @returns The distance to the Sun in metres forthe given date.
 */
export function getSolarDistance(datetime: Date): number {
  // Get the eccentricity of the Earth's orbit:
  const e = getEccentricityOfOrbit(datetime)

  // Get the solar true anomaly:
  const ν = getSolarTrueAnomaly(datetime)

  // Calculate the distance to the Sun (in metres) from the Earth:
  return ((1.000001018 * (1 - e ** 2)) / (1 + e * Math.cos(radians(ν)))) * AU_IN_METERS
}

/*****************************************************************************************************************/

/**
 *
 * getHeliocentricJulianDate()
 *
 * Calculates the heliocentric Julian date of an observation, e.g., the Julian date at which the
 * light of the target would have arrived at the center of the Sun, which does not carry the
 * observer about the Sun over the year.
 *
 * The observer is displaced from the Sun, and so the light of a target arrives earlier or later
 * than it does at the Sun, by the displacement resolved along the direction to the target, which
 * reaches ~499 seconds for a target along the line to the Sun, e.g., the heliocentric Julian date
 * precedes the Julian date by it for a target behind the Sun, follows the Julian date by it for a
 * target opposite the Sun, and is the Julian date for a target perpendicular to the Sun.
 *
 * N.B. The displacement is the geometric position of the Sun, referred to the mean equator and
 * equinox of J2000.0, and so the coordinate of the target is taken to be referred to it too, e.g.,
 * as a catalogue coordinate of the ICRS is to within ~0.02 arcseconds.
 *
 * N.B. The heliocentric Julian date is of the time scale of the given date, e.g., UTC, and so it
 * is not continuous across a leap second.
 *
 * @param datetime - The date and time of the observation.
 * @param target - The equatorial coordinate of the target that was observed.
 * @returns The heliocentric Julian date of the observation.
 *
 */
export function getHeliocentricJulianDate(datetime: Date, target: EquatorialCoordinate): number {
  const JD = getJulianDate(datetime)

  // The geometric position of the Sun from the centre of the Earth, referred to the mean equator
  // and equinox of J2000.0 (in astronomical units):
  const sun = getGeometricSolarVector(datetime)

  // The unit vector of the direction to the target, in the same frame:
  const direction = convertEquatorialToCartesian(target)

  // The displacement of the Sun from the observer, resolved along the direction to the target,
  // e.g., the distance of the Sun by the cosine of the angle at the observer between the target
  // and the Sun. The Sun is nearer to the target than the observer is where the target is towards
  // the Sun, and so the light of it arrives at the Sun first (in SI metres):
  const projection = doDotProduct(sun, direction) * AU_IN_METERS

  // The light travel time over that displacement, e.g., the interval between the arrival of the
  // light at the Sun and its arrival at the observer, which is signed: the Sun is reached first
  // where the target lies beyond the Sun, and last where it lies opposite it:
  return JD - projection / c / 86400
}

/*****************************************************************************************************************/

/**
 *
 * getBarycentricJulianDate()
 *
 * Calculates the barycentric Julian date of an observation, e.g., the Julian date at which the
 * light of the target would have arrived at the barycenter of the solar system, which is an
 * inertial reference and so does not carry the observer about the Sun over the year.
 *
 * The observer is displaced from the barycenter, and so the light of a target arrives earlier or
 * later than it does at the barycenter, by the displacement resolved along the direction to the
 * target, which reaches ~499 seconds for a target along the line to the Sun.
 *
 * N.B. The displacement is resolved to the barycenter of the solar system, referred to the mean
 * equator and equinox of J2000.0, and so the coordinate of the target is taken to be referred to
 * it too, e.g., as a catalogue coordinate of the ICRS is to within ~0.02 arcseconds.
 *
 * @param datetime - The date and time of the observation.
 * @param target - The equatorial coordinate of the target that was observed.
 * @returns The barycentric Julian date of the observation.
 *
 */
export function getBarycentricJulianDate(datetime: Date, target: EquatorialCoordinate): number {
  const JD = getJulianDate(datetime)

  // The geometric position of the Sun from the observer, and of the Sun about the barycenter,
  // referred to the mean equator and equinox of J2000.0 (in astronomical units):
  const sun = getGeometricSolarVector(datetime)

  const barycentric = getBarycentricSolarVector(datetime)

  // The unit vector of the direction to the target, in the same frame:
  const direction = convertEquatorialToCartesian(target)

  // The displacement of the observer from the barycenter, resolved along the direction to the
  // target. The observer is nearer to the target than the barycenter is where the target is away
  // from the Sun, and so the light of it arrives at the observer first (in SI metres):
  const projection =
    (doDotProduct(barycentric, direction) - doDotProduct(sun, direction)) * AU_IN_METERS

  // The light travel time over that displacement, e.g., the interval between the arrival of the
  // light at the observer and its arrival at the barycenter, which is signed: the barycenter is
  // reached first where the target lies beyond the Sun, and last where it lies opposite it:
  return JD + projection / c / 86400
}

/*****************************************************************************************************************/

/**
 *
 * The geometric altitude of the centre of the Sun at which it rises and sets (in degrees), e.g.,
 * the standard almanac convention of the ~16 arcminute semidiameter of the Sun and the standard
 * ~34 arcminutes of refraction at the horizon, at which the upper limb of the Sun appears to
 * touch the horizon.
 *
 */
export const SOLAR_STANDARD_ALTITUDE_OF_RISE_AND_SET = -0.8333 as const

/*****************************************************************************************************************/

// The geometric altitude of the centre of the Sun (in degrees), e.g., the altitude the standard
// almanac convention of rise and set is stated against, which is not corrected for refraction.
//
// N.B. The altitude is resolved from the apparent hour angle of the Sun, e.g., taken against
// the apparent sidereal time, as the right ascension of the Sun is an apparent place that
// carries the nutation in longitude, which the mean sidereal time would leave unbalanced by
// the equation of the equinoxes:
const getSolarGeometricAltitude = (datetime: Date, observer: GeographicCoordinate): number => {
  const { ra, dec } = getSolarEquatorialCoordinate(datetime)

  // Get the apparent hour angle of the Sun (in radians):
  const ha = radians(getApparentHourAngle(datetime, observer.longitude, ra))

  const φ = radians(observer.latitude)

  const δ = radians(dec)

  return degrees(Math.asin(Math.sin(φ) * Math.sin(δ) + Math.cos(φ) * Math.cos(δ) * Math.cos(ha)))
}

/*****************************************************************************************************************/

// The meridian transit of the Sun nearest the mean solar noon of the given date (in Unix
// milliseconds), e.g., the local solar noon, at which the hour angle of the Sun vanishes,
// resolved by a bisection about the mean solar noon, within which the hour angle is monotonic
// and crosses zero exactly once:
const getSolarMeridianTransit = (datetime: Date, observer: GeographicCoordinate): number => {
  // The mean solar noon of the given date, e.g., 12h at the meridian of the observer, taking the
  // day boundary in UTC so as to be independent of the timezone of the host system:
  const estimate =
    Date.UTC(datetime.getUTCFullYear(), datetime.getUTCMonth(), datetime.getUTCDate(), 12) -
    (observer.longitude / 15) * 3600000

  // The signed hour angle of the Sun, taken the shorter of the two ways about the sphere, which
  // is negative before the transit, positive after it, and increases through zero at ~15 degrees
  // per hour.
  //
  // N.B. The hour angle is the apparent hour angle, e.g., taken against the apparent sidereal
  // time, as the right ascension of the Sun is an apparent place that carries the nutation in
  // longitude, which the mean sidereal time would leave unbalanced by the equation of the
  // equinoxes, e.g., by up to ~±1.1 seconds of time:
  const ha = (when: number): number => {
    const { ra } = getSolarEquatorialCoordinate(new Date(when))

    return ((getApparentHourAngle(new Date(when), observer.longitude, ra) + 180) % 360) - 180
  }

  // The true transit is within the ~16 minutes of the equation of time of the mean solar noon,
  // and so the hour angle is of opposite signs two hours to either side of it:
  let below = estimate - 2 * 3600000

  let above = estimate + 2 * 3600000

  while (above - below > 100) {
    const middle = (below + above) / 2

    if (ha(middle) < 0) {
      below = middle
    } else {
      above = middle
    }
  }

  return (below + above) / 2
}

/*****************************************************************************************************************/

/**
 *
 * getSolarNoon()
 *
 * The solar noon is the meridian transit of the Sun, e.g., the instant at which the hour angle
 * of the Sun vanishes, nearest the mean solar noon of the given date. The transit is resolved
 * for every observer, including an observer in a polar day or a polar night, for whom the Sun
 * still crosses the local meridian.
 *
 * @param datetime - The date to resolve the solar noon for, with the day taken in UTC.
 * @param observer - The geographic coordinate of the observer.
 * @returns The solar noon of the given date for the observer.
 *
 */
export function getSolarNoon(datetime: Date, observer: GeographicCoordinate): Date {
  return new Date(getSolarMeridianTransit(datetime, observer))
}

/*****************************************************************************************************************/

// The crossing of the geometric altitude of the Sun through the standard almanac altitude of
// rise and set, resolved by a bisection between the start and the end of an interval in which the
// altitude is monotonic (in Unix milliseconds), e.g., upwards for the rise, and downwards for the
// set:
const getSolarHorizonCrossingWithin = (
  start: number,
  end: number,
  observer: GeographicCoordinate,
  rise: boolean
): Date | null => {
  // The altitude of the crossing, e.g., the standard almanac altitude, depressed below the
  // astronomical horizon by the elevation of the observer:
  const h = SOLAR_STANDARD_ALTITUDE_OF_RISE_AND_SET - getLocalHorizon(observer.elevation ?? 0)

  // The end of the interval at which the Sun is at its lowest, e.g., its start for the rise, and
  // its end for the set:
  let below = rise ? start : end

  let above = rise ? end : start

  // The Sun does not cross the horizon for an observer in perpetual daylight or in perpetual
  // night. The conditions are negated so that an altitude that is not a number does not resolve
  // to a crossing:
  if (
    !(getSolarGeometricAltitude(new Date(below), observer) < h) ||
    !(getSolarGeometricAltitude(new Date(above), observer) > h)
  ) {
    return null
  }

  while (Math.abs(above - below) > 100) {
    const middle = (above + below) / 2

    if (getSolarGeometricAltitude(new Date(middle), observer) < h) {
      below = middle
    } else {
      above = middle
    }
  }

  return new Date((above + below) / 2)
}

/*****************************************************************************************************************/

// The crossing of the geometric altitude of the Sun through the standard almanac altitude of
// rise and set, between the meridian transit and the lower culmination half a solar day to either
// side of it, between which the altitude is monotonic:
const getSolarHorizonCrossing = (
  transit: number,
  observer: GeographicCoordinate,
  rise: boolean
): Date | null => {
  const before = transit - 12 * 3600000

  const after = transit + 12 * 3600000

  // The Sun rises before the transit and sets after it, other than for an observer at a pole, or
  // within a fraction of a degree of one, where the motion of the Sun in declination outweighs its
  // diurnal arc, and so where the one sunrise of the year can follow the transit, and the one
  // sunset of the year can precede it:
  return rise
    ? (getSolarHorizonCrossingWithin(before, transit, observer, rise) ??
        getSolarHorizonCrossingWithin(transit, after, observer, rise))
    : (getSolarHorizonCrossingWithin(transit, after, observer, rise) ??
        getSolarHorizonCrossingWithin(before, transit, observer, rise))
}

/*****************************************************************************************************************/

/**
 *
 * getSunrise()
 *
 * The sunrise is the instant at which the upper limb of the Sun appears to touch the horizon as
 * it rises, e.g., the standard almanac convention at which the geometric altitude of the centre
 * of the Sun reaches the standard altitude of -0.8333°, which carries the semidiameter of the
 * Sun and the standard refraction at the horizon, and which is depressed below the astronomical
 * horizon by the elevation of the observer.
 *
 * N.B. The refraction within the standard altitude is a fixed convention, and so the sunrise is
 * resolved against the geometric altitude of the Sun, and is not corrected for the refraction
 * of the atmospheric conditions of the observation.
 *
 * @param datetime - The date to resolve the sunrise for, with the day taken in UTC.
 * @param observer - The geographic coordinate of the observer.
 * @returns The sunrise of the given date for the observer, or null where the Sun does not cross
 * the horizon, e.g., for an observer in a polar day or a polar night.
 *
 */
export function getSunrise(datetime: Date, observer: GeographicCoordinate): Date | null {
  return getSolarHorizonCrossing(getSolarMeridianTransit(datetime, observer), observer, true)
}

/*****************************************************************************************************************/

/**
 *
 * getSunset()
 *
 * The sunset is the instant at which the upper limb of the Sun appears to touch the horizon as
 * it sets, e.g., the standard almanac convention at which the geometric altitude of the centre
 * of the Sun reaches the standard altitude of -0.8333°, which carries the semidiameter of the
 * Sun and the standard refraction at the horizon, and which is depressed below the astronomical
 * horizon by the elevation of the observer.
 *
 * N.B. The refraction within the standard altitude is a fixed convention, and so the sunset is
 * resolved against the geometric altitude of the Sun, and is not corrected for the refraction
 * of the atmospheric conditions of the observation.
 *
 * @param datetime - The date to resolve the sunset for, with the day taken in UTC.
 * @param observer - The geographic coordinate of the observer.
 * @returns The sunset of the given date for the observer, or null where the Sun does not cross
 * the horizon, e.g., for an observer in a polar day or a polar night.
 *
 */
export function getSunset(datetime: Date, observer: GeographicCoordinate): Date | null {
  return getSolarHorizonCrossing(getSolarMeridianTransit(datetime, observer), observer, false)
}

/*****************************************************************************************************************/
