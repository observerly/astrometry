/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/night
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { getApparentHourAngle } from './astrometry'

import type { GeographicCoordinate } from './common'

import { J2000 } from './constants'

import { getJulianDate } from './epoch'

import { getLocalHorizon } from './observer'

import {
  DEFAULT_SURFACE_PRESSURE,
  DEFAULT_SURFACE_TEMPERATURE,
  getCorrectionToHorizontalForRefraction
} from './refraction'

import { getSolarEquatorialCoordinate } from './sun'

import { convertRadiansToDegrees as degrees, convertDegreesToRadians as radians } from './utilities'

/*****************************************************************************************************************/

// The apparent altitude of the centre of the Sun (in degrees), e.g., its true altitude
// corrected for the refraction of the given atmospheric conditions.
//
// N.B. The altitude is resolved from the apparent hour angle of the Sun, e.g., taken against
// the apparent sidereal time, as the right ascension of the Sun is an apparent place that
// carries the nutation in longitude, which the mean sidereal time would leave unbalanced by
// the equation of the equinoxes:
const getApparentSolarAltitude = (
  datetime: Date,
  observer: GeographicCoordinate,
  temperature: number,
  pressure: number
): number => {
  const { ra, dec } = getSolarEquatorialCoordinate(datetime)

  // Get the apparent hour angle of the Sun (in radians):
  const ha = radians(getApparentHourAngle(datetime, observer.longitude, ra))

  const φ = radians(observer.latitude)

  const δ = radians(dec)

  // The geometric altitude of the centre of the Sun (in degrees):
  const alt = degrees(
    Math.asin(Math.sin(φ) * Math.sin(δ) + Math.cos(φ) * Math.cos(δ) * Math.cos(ha))
  )

  // The refraction does not correct the azimuthal angle, and so it is given as zero:
  return getCorrectionToHorizontalForRefraction({ alt, az: 0 }, temperature, pressure).alt
}

/*****************************************************************************************************************/

/**
 *
 * getGeneralizedSolarTransit()
 *
 * This is a lower accuracy method for calculating the transit of the Sun.
 *
 * Atmospheric conditions are not taken into account.
 *
 * The events are those of the UTC date of the datetime given, whatever its time of day.
 *
 * @param datetime - The UTC date to calculate the generalized solar transit for.
 * @param observer - The geographic coordinates of the observer.
 * @returns The generalized solar transit for the given date.
 *
 */
export function getGeneralizedSolarTransit(
  datetime: Date,
  observer: GeographicCoordinate
): {
  sunrise: Date | null
  noon: Date | null
  sunset: Date | null
  J: number
  ha: number
} {
  const { latitude, longitude } = observer

  // Set the datetime to be at midnight UTC for the date specified, taking a copy of the
  // datetime so as to not modify the date given by the caller, so that the events are those of
  // the UTC date whatever the time of day, e.g., 15:00 UTC on the 14th of May 2021 resolves the
  // events of the 14th, where the Julian Date of the datetime itself would resolve the 15th:
  const midnight = new Date(
    Date.UTC(datetime.getUTCFullYear(), datetime.getUTCMonth(), datetime.getUTCDate(), 0, 0, 0, 0)
  )

  // Get the Julian Date at midnight UTC on the date specified:
  const JD = getJulianDate(midnight)

  const n = Math.ceil(JD - (J2000 + 0.0009) + 69.184 / 86400.0)

  // Calculate the mean solar time, J*:
  const J = n - longitude / 360

  // Calculate the mean solar anomaly, M:
  const M = (357.5291 + 0.98560028 * J) % 360

  // Calculate the equation of the center, C:
  const C =
    1.9148 * Math.sin(radians(M)) +
    0.02 * Math.sin(radians(2 * M)) +
    0.0003 * Math.sin(radians(3 * M))

  const λ = (M + C + 180 + 102.9372) % 360

  const Jt = J2000 + J + 0.0053 * Math.sin(radians(M)) - 0.0069 * Math.sin(radians(2 * λ))

  const dec = degrees(Math.asin(Math.sin(radians(λ)) * Math.sin(radians(23.45))))

  // The cosine of the hour angle of the Sun at the horizon:
  const cosha =
    (Math.sin(radians(-0.833)) - Math.sin(radians(latitude)) * Math.sin(radians(dec))) /
    (Math.cos(radians(latitude)) * Math.cos(radians(dec)))

  const noon = new Date((Jt - 2440587.5) * 86400 * 1000)

  // The Sun does not cross the horizon for an observer in perpetual daylight or in perpetual
  // night, e.g., at the poles, and so there is no sunrise or sunset for the date given:
  if (!Number.isFinite(cosha) || Math.abs(cosha) > 1) {
    return {
      sunrise: null,
      noon,
      sunset: null,
      J,
      ha: Number.NaN
    }
  }

  const ha = degrees(Math.acos(cosha))

  const Jr = Jt - ha / 360

  const Js = Jt + ha / 360

  return {
    sunrise: new Date((Jr - 2440587.5) * 86400 * 1000),
    noon,
    sunset: new Date((Js - 2440587.5) * 86400 * 1000),
    J,
    ha
  }
}

/*****************************************************************************************************************/

export function getSolarTransit(
  datetime: Date,
  observer: GeographicCoordinate,
  horizon = -12,
  temperature = DEFAULT_SURFACE_TEMPERATURE,
  pressure = DEFAULT_SURFACE_PRESSURE
): {
  sunrise: Date | null
  noon: Date | null
  sunset: Date | null
} {
  // Set the datetime to be at midnight UTC for the date specified, taking a copy of the
  // datetime so as to not modify the date given by the caller, and deriving the day
  // boundary in UTC so as to be independent of the timezone of the host system:
  const midnight = new Date(
    Date.UTC(datetime.getUTCFullYear(), datetime.getUTCMonth(), datetime.getUTCDate(), 0, 0, 0, 0)
  )

  // The transit of the Sun, e.g., local noon, which does not depend on the horizon:
  const { noon } = getGeneralizedSolarTransit(midnight, observer)

  if (!noon) {
    return { sunrise: null, noon: null, sunset: null }
  }

  // The altitude the events are resolved at, e.g., the horizon given by the caller, depressed
  // below the astronomical horizon by the elevation of the observer:
  const h = horizon - getLocalHorizon(observer.elevation ?? 0)

  // The apparent altitude of the Sun, e.g., its true altitude corrected for refraction, which
  // vanishes for an altitude below -1° and so does not perturb a twilight horizon:
  const altitude = (when: Date): number => {
    return getApparentSolarAltitude(when, observer, temperature, pressure)
  }

  // The generalized transit is an explicitly lower accuracy estimate, and so the culminations are
  // refined against the apparent altitude itself, by a ternary search about the estimate, within
  // which the altitude is unimodal. The estimate is otherwise up to ~2 minutes from the true
  // culmination, and so an event shorter than twice that, e.g., a grazing rise at the boundary of
  // the polar day, could be rejected from an altitude sampled on the wrong side of the horizon:
  const culmination = (estimate: number, highest: boolean): number => {
    let lower = estimate - 40 * 60000

    let upper = estimate + 40 * 60000

    while (upper - lower > 100) {
      const first = lower + (upper - lower) / 3

      const second = upper - (upper - lower) / 3

      const closer = highest
        ? altitude(new Date(first)) > altitude(new Date(second))
        : altitude(new Date(first)) < altitude(new Date(second))

      if (closer) {
        upper = second
      } else {
        lower = first
      }
    }

    return (lower + upper) / 2
  }

  // The upper culmination, at which the apparent altitude of the Sun is at its maximum:
  const transit = culmination(noon.getTime(), true)

  // The meridian transit of the Sun, e.g., the local solar noon, at which the hour angle of the
  // Sun vanishes, resolved by a bisection about the estimate, within which the hour angle is
  // monotonic and crosses zero exactly once.
  //
  // N.B. The meridian transit is not the culmination: the altitude of the Sun is at its maximum
  // where the motion of the Sun in declination balances the fall of the diurnal arc, and so, at
  // an equinox, where the declination changes at its fastest, the culmination at a mid latitude
  // is displaced by ~20 seconds from the meridian:
  const meridian = (estimate: number): number => {
    // The signed hour angle of the Sun, taken the shorter of the two ways about the sphere,
    // which is negative before the transit, positive after it, and increases through zero at
    // ~15 degrees per hour.
    //
    // N.B. The hour angle is the apparent hour angle, e.g., taken against the apparent sidereal
    // time, as the right ascension of the Sun is an apparent place that carries the nutation in
    // longitude, which the mean sidereal time would leave unbalanced by the equation of the
    // equinoxes, e.g., by up to ~±1.1 seconds of time:
    const ha = (when: number): number => {
      const { ra } = getSolarEquatorialCoordinate(new Date(when))

      return ((getApparentHourAngle(new Date(when), observer.longitude, ra) + 180) % 360) - 180
    }

    let below = estimate - 40 * 60000

    let above = estimate + 40 * 60000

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

  // The apparent altitude of the Sun is at its maximum at the upper culmination, at its minimum
  // at the lower culmination half a solar day to either side, and is monotonic between the two,
  // and so it crosses the horizon exactly once in that interval where the horizon lies between
  // them, e.g., upwards for the rise, and downwards for the set.
  //
  // N.B. Whether the horizon is reachable is decided from the same apparent altitude the crossing
  // is resolved against, and not from the geometric hour angle: the refraction lifts the Sun by
  // up to ~0.5°, and so, near the boundary of the polar day, the Sun crosses the horizon
  // apparently while remaining below it geometrically:
  const crossing = (start: number, end: number, rise: boolean): Date | null => {
    // The end of the interval at which the Sun is at its lowest, e.g., its start for the rise, and
    // its end for the set:
    let below = rise ? start : end

    let above = rise ? end : start

    // The conditions are negated so that an altitude that is not a number does not resolve to a
    // crossing:
    if (!(altitude(new Date(below)) < h) || !(altitude(new Date(above)) > h)) {
      return null
    }

    while (Math.abs(above - below) > 100) {
      const middle = (above + below) / 2

      if (altitude(new Date(middle)) < h) {
        below = middle
      } else {
        above = middle
      }
    }

    return new Date((above + below) / 2)
  }

  // The lower culminations before and after the transit, at which the apparent altitude of the Sun
  // is at its minimum:
  const before = culmination(transit - 12 * 3600000, false)

  const after = culmination(transit + 12 * 3600000, false)

  // The Sun rises before the transit and sets after it, other than for an observer at a pole, or
  // within a fraction of a degree of one, where the motion of the Sun in declination outweighs its
  // diurnal arc, and so where the one sunrise of the year can follow the transit, and the one
  // sunset of the year can precede it:
  const sunrise = crossing(before, transit, true) ?? crossing(transit, after, true)

  const sunset = crossing(transit, after, false) ?? crossing(before, transit, false)

  // The Sun does not cross the horizon for an observer in perpetual daylight or perpetual night:
  if (sunrise === null && sunset === null) {
    return { sunrise: null, noon: null, sunset: null }
  }

  // N.B. On the day that borders a season without a crossing, e.g., the first or last night of
  // the polar day at a twilight horizon, the Sun crosses the horizon only once, and so the one
  // crossing is returned, and the other is null, rather than both being discarded:

  // The noon returned is the refined meridian transit itself, and not the lower accuracy
  // estimate it was resolved about, which is up to ~10 seconds from the true transit:
  return { sunrise, noon: new Date(meridian(noon.getTime())), sunset }
}

/*****************************************************************************************************************/

/**
 *
 * getNight()
 *
 * Calculates the start and end of the next night for the observer at the given date.
 *
 * @param datetime - The date to calculate the extent of the next night for.
 * @param observer - The geographic coordinates of the observer.
 * @param horizon - The horizon altitude to use for the calculation.
 * @param temperature - The temperature to use for the calculation.
 * @param pressure - The pressure to use for the calculation.
 * @returns The start and end of the next night for the observer.
 *
 */
export function getNight(
  datetime: Date,
  observer: GeographicCoordinate,
  horizon = -12,
  temperature = DEFAULT_SURFACE_TEMPERATURE,
  pressure = DEFAULT_SURFACE_PRESSURE
): {
  start: Date | null
  end: Date | null
} {
  const { sunset } = getSolarTransit(datetime, observer, horizon, temperature, pressure)

  const { sunrise } = getSolarTransit(
    new Date(datetime.getTime() + 60000 * 60 * 24),
    observer,
    horizon,
    temperature,
    pressure
  )

  // The observer could be in perpetual daylight or perpetual night, e.g., the North Pole or South Pole:
  return {
    start: sunset,
    end: sunrise
  }
}

/*****************************************************************************************************************/

export function isNight(
  datetime: Date,
  observer: GeographicCoordinate,
  horizon = -12,
  temperature = DEFAULT_SURFACE_TEMPERATURE,
  pressure = DEFAULT_SURFACE_PRESSURE
): boolean {
  // The altitude the night is resolved at, e.g., the horizon given by the caller, depressed
  // below the astronomical horizon by the elevation of the observer:
  const h = horizon - getLocalHorizon(observer.elevation ?? 0)

  // The apparent altitude of the Sun at the time of observation:
  const alt = getApparentSolarAltitude(datetime, observer, temperature, pressure)

  // It is night where the Sun is below the horizon at the time of observation. The altitude is
  // compared directly, rather than the time against a sunrise and a sunset, which do not exist
  // for an observer in perpetual daylight or in perpetual night, e.g., it is night all day for
  // an observer in polar night, for whom there is no sunrise to compare against:
  return alt < h
}

/*****************************************************************************************************************/
