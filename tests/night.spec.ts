/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/moon
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { describe, expect, it } from 'vitest'

/*****************************************************************************************************************/

import {
  DEFAULT_SURFACE_PRESSURE,
  DEFAULT_SURFACE_TEMPERATURE,
  getApparentHourAngle,
  getCorrectionToHorizontalForRefraction,
  getGeneralizedSolarTransit,
  getNight,
  getSolarEquatorialCoordinate,
  getSolarTransit,
  isNight
} from '../src'

import {
  convertRadiansToDegrees as degrees,
  convertDegreesToRadians as radians
} from '../src/utilities'

/*****************************************************************************************************************/

// For testing we need to specify a date because most calculations are
// differential w.r.t a time component. We set it to the author's birthday:
const datetime = new Date('2021-05-14T03:00:00.000+00:00')

// For testing, we will fix the latitude to be the Isles of Scilly, Cornwall, UK.
const latitude: number = 49.914425

// For testing, we will fix the longitude to be the Isles of Scilly, Cornwall, UK.
const longitude: number = -6.315165

// For testing the poles, we will fix the observer to be at Alert, Nunavut, Canada, which is within
// the Arctic Circle, and therefore experiences both perpetual daylight and perpetual night:
const alert = { latitude: 82.501944, longitude: -62.348056 }

/*****************************************************************************************************************/

describe('getGeneralizedSolarTransit', () => {
  it('should be defined', () => {
    expect(getGeneralizedSolarTransit).toBeDefined()
  })

  it('should return the sunrise, noon and sunset for an observer for whom the Sun crosses the horizon', () => {
    const { sunrise, noon, sunset, ha } = getGeneralizedSolarTransit(datetime, {
      latitude,
      longitude
    })

    expect(sunrise).toBeInstanceOf(Date)
    expect(noon).toBeInstanceOf(Date)
    expect(sunset).toBeInstanceOf(Date)

    expect(Number.isNaN(sunrise?.getTime())).toBe(false)
    expect(Number.isNaN(noon?.getTime())).toBe(false)
    expect(Number.isNaN(sunset?.getTime())).toBe(false)

    expect(Number.isFinite(ha)).toBe(true)
  })

  it('should return the sunrise, noon and sunset of the given date for the Isles of Scilly, Cornwall, UK', () => {
    const { sunrise, noon, sunset, J, ha } = getGeneralizedSolarTransit(datetime, {
      latitude,
      longitude
    })

    expect(sunrise).toEqual(new Date('2021-05-14T04:40:58.540Z'))
    expect(noon).toEqual(new Date('2021-05-14T12:21:40.985Z'))
    expect(sunset).toEqual(new Date('2021-05-14T20:02:23.430Z'))
    expect(J).toBe(7804.017542125)
    expect(ha).toBe(115.17685519818016)
  })

  it('should return a mean solar time of zero at the J2000.0 epoch for an observer on the prime meridian', () => {
    const { sunrise, noon, sunset, J, ha } = getGeneralizedSolarTransit(
      new Date('2000-01-01T12:00:00.000+00:00'),
      { latitude: 0, longitude: 0 }
    )

    expect(J).toBeCloseTo(0, 15)
    expect(ha).toBe(90.90523746241098)
    expect(sunrise).toEqual(new Date('2000-01-01T05:59:34.351Z'))
    expect(noon).toEqual(new Date('2000-01-01T12:03:11.608Z'))
    expect(sunset).toEqual(new Date('2000-01-01T18:06:48.865Z'))
  })

  it('should return a noon about three minutes after 12h UT at the J2000.0 epoch, e.g., the equation of time', () => {
    const { noon } = getGeneralizedSolarTransit(new Date('2000-01-01T12:00:00.000+00:00'), {
      latitude: 0,
      longitude: 0
    })

    const minutes = ((noon?.getTime() ?? 0) - Date.UTC(2000, 0, 1, 12)) / 60000

    expect(minutes).toBeGreaterThan(3)
    expect(minutes).toBeLessThan(3.5)
  })

  it('should return a noon midway between the sunrise and the sunset', () => {
    const { sunrise, noon, sunset } = getGeneralizedSolarTransit(datetime, {
      latitude,
      longitude
    })

    const midway = ((sunrise?.getTime() ?? 0) + (sunset?.getTime() ?? 0)) / 2

    expect(Math.abs((noon?.getTime() ?? 0) - midway)).toBeLessThanOrEqual(1)
  })

  it('should return the noon and mean solar time of the given date for an observer in perpetual daylight', () => {
    const { noon, J, ha } = getGeneralizedSolarTransit(
      new Date('2021-06-21T00:00:00.000+00:00'),
      alert
    )

    expect(noon).toEqual(new Date('2021-06-21T16:11:11.266Z'))
    expect(J).toBe(7842.173189044444)
    expect(Number.isNaN(ha)).toBe(true)
  })

  it('should not modify the datetime given by the caller', () => {
    const when = new Date('2021-05-14T03:00:00.000+00:00')
    getGeneralizedSolarTransit(when, { latitude, longitude })
    expect(when).toEqual(new Date('2021-05-14T03:00:00.000+00:00'))
  })

  it('should return no sunrise or sunset for an observer in perpetual daylight', () => {
    const { sunrise, noon, sunset } = getGeneralizedSolarTransit(
      new Date('2021-06-21T00:00:00.000+00:00'),
      alert
    )

    expect(sunrise).toBeNull()
    expect(sunset).toBeNull()

    // The Sun still culminates at local noon, even when it does not cross the horizon:
    expect(noon).toBeInstanceOf(Date)
    expect(Number.isNaN(noon?.getTime())).toBe(false)
  })

  it('should return no sunrise or sunset for an observer in perpetual night', () => {
    const { sunrise, noon, sunset } = getGeneralizedSolarTransit(
      new Date('2021-12-21T00:00:00.000+00:00'),
      alert
    )

    expect(sunrise).toBeNull()
    expect(sunset).toBeNull()

    expect(noon).toBeInstanceOf(Date)
    expect(Number.isNaN(noon?.getTime())).toBe(false)
  })

  it('should return no sunrise or sunset for an observer at the north pole', () => {
    const { sunrise, sunset } = getGeneralizedSolarTransit(
      new Date('2021-06-21T00:00:00.000+00:00'),
      { latitude: 90, longitude: 0 }
    )

    expect(sunrise).toBeNull()
    expect(sunset).toBeNull()
  })

  it('should return the events of the given UTC date for a datetime after 12:00 UTC', () => {
    const { sunrise, noon, sunset, J, ha } = getGeneralizedSolarTransit(
      new Date('2021-05-14T15:00:00.000+00:00'),
      { latitude, longitude }
    )

    // The events are those of the 14th of May 2021, e.g., as resolved from 03:00 UTC on that date:
    expect(sunrise).toEqual(new Date('2021-05-14T04:40:58.540Z'))
    expect(noon).toEqual(new Date('2021-05-14T12:21:40.985Z'))
    expect(sunset).toEqual(new Date('2021-05-14T20:02:23.430Z'))
    expect(J).toBe(7804.017542125)
    expect(ha).toBe(115.17685519818016)
  })

  it('should return a noon close to the ERFA transit of the given UTC date for a datetime after 12:00 UTC', () => {
    const { noon } = getGeneralizedSolarTransit(new Date('2021-05-14T18:00:00.000+00:00'), {
      latitude,
      longitude
    })

    // The meridian transit of the Sun for the Isles of Scilly is on the 14th of May 2021 at
    // ~12:21:36.864 UTC (ERFA epv00), e.g., the estimate is ~4 seconds from it:
    const transit = Date.parse('2021-05-14T12:21:36.864Z')

    expect(Math.abs((noon?.getTime() ?? 0) - transit)).toBeLessThan(10 * 1000)
  })

  it('should return the same events either side of 12:00:08 UTC on the given date', () => {
    const before = getGeneralizedSolarTransit(new Date('2021-05-14T12:00:08.000+00:00'), {
      latitude,
      longitude
    })

    const after = getGeneralizedSolarTransit(new Date('2021-05-14T12:00:09.000+00:00'), {
      latitude,
      longitude
    })

    expect(after).toEqual(before)
    expect(after.noon).toEqual(new Date('2021-05-14T12:21:40.985Z'))
  })

  it('should return the same events for every time of day of the given UTC date', () => {
    const midnight = getGeneralizedSolarTransit(new Date('2021-05-14T00:00:00.000+00:00'), {
      latitude,
      longitude
    })

    // Every quarter of an hour of the date, through to the last millisecond before midnight:
    for (let minute = 0; minute < 1440; minute += 15) {
      const when = new Date(Date.UTC(2021, 4, 14, 0, minute))

      expect(getGeneralizedSolarTransit(when, { latitude, longitude })).toEqual(midnight)
    }

    expect(
      getGeneralizedSolarTransit(new Date('2021-05-14T23:59:59.999+00:00'), { latitude, longitude })
    ).toEqual(midnight)
  })

  it('should return the events of the following UTC date from midnight UTC onwards', () => {
    const { noon, J } = getGeneralizedSolarTransit(new Date('2021-05-15T00:00:00.000+00:00'), {
      latitude,
      longitude
    })

    expect(noon).toEqual(new Date('2021-05-15T12:21:42.196Z'))
    expect(J).toBe(7805.017542125)
  })

  it('should return the same events for every time of day of the given UTC date near the antimeridian', () => {
    // An observer either side of the antimeridian, e.g., whose local noon falls close to 0h UTC:
    for (const observer of [
      { latitude: 10, longitude: 179.5 },
      { latitude: 10, longitude: -179.5 }
    ]) {
      const midnight = getGeneralizedSolarTransit(
        new Date('2021-05-14T00:00:00.000+00:00'),
        observer
      )

      const evening = getGeneralizedSolarTransit(
        new Date('2021-05-14T23:59:59.999+00:00'),
        observer
      )

      expect(evening).toEqual(midnight)
    }
  })

  it('should return the events of the given UTC date for a datetime given in a timezone ahead of UTC', () => {
    // 01:00 on the 15th of May 2021 in UTC+10:00 is 15:00 UTC on the 14th of May 2021:
    const { noon } = getGeneralizedSolarTransit(new Date('2021-05-15T01:00:00.000+10:00'), {
      latitude,
      longitude
    })

    expect(noon).toEqual(new Date('2021-05-14T12:21:40.985Z'))
  })
})

/*****************************************************************************************************************/

describe('getSolarTransit', () => {
  it('should be defined', () => {
    expect(getSolarTransit).toBeDefined()
  })

  it('should return the correct solar transit for the observer at a horizon of 0 degrees', () => {
    const { sunrise, noon, sunset } = getSolarTransit(
      datetime,
      {
        latitude,
        longitude
      },
      0
    )

    expect(sunrise).toBeInstanceOf(Date)
    expect(noon).toBeInstanceOf(Date)
    expect(sunset).toBeInstanceOf(Date)

    expect(sunrise?.toISOString()).toBe('2021-05-14T04:42:44.947Z')
    expect(noon?.toISOString()).toBe('2021-05-14T12:21:36.700Z')
    expect(sunset?.toISOString()).toBe('2021-05-14T20:01:22.077Z')
  })

  it('should return the correct solar transit for the observer at a horizon of -6 degrees', () => {
    const { sunrise, noon, sunset } = getSolarTransit(
      datetime,
      {
        latitude,
        longitude
      },
      -6
    )

    expect(sunrise).toBeInstanceOf(Date)
    expect(noon).toBeInstanceOf(Date)
    expect(sunset).toBeInstanceOf(Date)

    expect(sunrise?.toISOString()).toBe('2021-05-14T04:01:49.410Z')
    expect(noon?.toISOString()).toBe('2021-05-14T12:21:36.700Z')
    expect(sunset?.toISOString()).toBe('2021-05-14T20:42:31.302Z')
  })

  it('should not modify the datetime given by the caller', () => {
    const when = new Date('2021-05-14T12:34:56.000+00:00')

    getSolarTransit(when, {
      latitude,
      longitude
    })

    expect(when.toISOString()).toBe('2021-05-14T12:34:56.000Z')
  })

  it('should return the same solar transit irrespective of the host timezone', () => {
    const TZ = process.env.TZ

    try {
      // The day boundary is derived in UTC, and is therefore independent of the timezone
      // of the host system the library is running on:
      for (const timezone of ['Pacific/Auckland', 'America/New_York']) {
        process.env.TZ = timezone

        const { sunrise, noon, sunset } = getSolarTransit(
          datetime,
          {
            latitude,
            longitude
          },
          -6
        )

        expect(sunrise?.toISOString()).toBe('2021-05-14T04:01:49.410Z')
        expect(noon?.toISOString()).toBe('2021-05-14T12:21:36.700Z')
        expect(sunset?.toISOString()).toBe('2021-05-14T20:42:31.302Z')
      }
    } finally {
      process.env.TZ = TZ
    }
  })
})

/*****************************************************************************************************************/

describe('getNight', () => {
  it('should be defined', () => {
    expect(getNight).toBeDefined()
  })

  it('should return the correct night for the observer at a horizon of 0 degrees', () => {
    const { start, end } = getNight(
      datetime,
      {
        latitude,
        longitude
      },
      0
    )

    expect(start).toBeInstanceOf(Date)
    expect(end).toBeInstanceOf(Date)

    expect(start?.toISOString()).toBe('2021-05-14T20:01:22.077Z')
    expect(end?.toISOString()).toBe('2021-05-15T04:41:21.810Z')
  })

  it('should return the correct night for the observer at a horizon of -18 degrees', () => {
    const { start, end } = getNight(
      datetime,
      {
        latitude: -34.209327109,
        longitude: -71.240122387
      },
      -12
    )

    expect(start).toBeInstanceOf(Date)
    expect(end).toBeInstanceOf(Date)

    expect(start?.toISOString()).toBe('2021-05-14T22:48:59.385Z')
    expect(end?.toISOString()).toBe('2021-05-15T10:33:57.271Z')
  })

  it.each([
    ['2025-05-30', '2025-05-30T23:49:28.935Z', '2025-05-31T00:31:00.059Z'],
    ['2025-07-11', '2025-07-12T00:01:03.389Z', '2025-07-12T00:36:04.202Z']
  ])(
    'should return both ends of the night that borders a season without one for %s',
    (date, start, end) => {
      // In Edinburgh the Sun stays above -12° all night from the 31st of May to the 10th of July, and
      // so on the nights either side of that season the Sun crosses -12° on one day of the night
      // only, e.g., the one crossing of each day is kept, and not discarded for want of the other:
      const night = getNight(new Date(`${date}T12:00:00Z`), {
        latitude: 55.9533,
        longitude: -3.1883
      })

      expect(night.start?.toISOString()).toBe(start)
      expect(night.end?.toISOString()).toBe(end)
    }
  )
})

/*****************************************************************************************************************/

describe('isNight', () => {
  it('should be defined', () => {
    expect(isNight).toBeDefined()
  })

  it('should return true for the observer at a horizon of 0 degrees', () => {
    expect(
      isNight(
        datetime,
        {
          latitude,
          longitude
        },
        0
      )
    ).toBe(true)
  })

  it('should return true for the observer at a horizon of 0 degrees at midnight on the current day', () => {
    expect(
      isNight(
        datetime,
        {
          latitude,
          longitude
        },
        0
      )
    ).toBe(true)
  })

  it('should return false for the observer at a horizon of 0 degrees after sunrise at ~7am on the current day', () => {
    expect(
      isNight(
        new Date('2021-05-14T06:55:00.000+00:00'),
        {
          latitude,
          longitude
        },
        0
      )
    ).toBe(false)
  })

  it('should return false for the observer at a horizon of 0 degrees after sunrise at "noon" on the current day', () => {
    expect(
      isNight(
        new Date('2021-05-14T12:00:00.000+00:00'),
        {
          latitude,
          longitude
        },
        0
      )
    ).toBe(false)
  })

  it('should return the same answer for an ambiguous local time irrespective of the host timezone', () => {
    const TZ = process.env.TZ

    try {
      // At the end of daylight saving in America/New_York, the local time 01:30 occurs twice, at
      // 05:30Z as EDT and again at 06:30Z as EST, and so it does not identify an instant. The Sun
      // has risen for the observer by 06:30Z, and so it is not night, whichever timezone the
      // library is running in:
      for (const timezone of ['UTC', 'America/New_York', 'Pacific/Auckland']) {
        process.env.TZ = timezone

        expect(
          isNight(
            new Date('2021-11-07T06:30:00.000+00:00'),
            {
              latitude,
              longitude
            },
            -12
          )
        ).toBe(false)
      }
    } finally {
      process.env.TZ = TZ
    }
  })

  it('should return true for the observer at a horizon of 0 degrees after sunset at 9pm on the current day', () => {
    expect(
      isNight(
        new Date('2021-05-14T21:00:00.000+00:00'),
        {
          latitude,
          longitude
        },
        0
      )
    ).toBe(true)
  })
})

/*****************************************************************************************************************/

describe('getSolarTransit at the horizon given by the caller', () => {
  // The apparent altitude of the Sun at a given time, for cross-checking the returned events,
  // sampled at the same default temperature and pressure the function under test resolves at,
  // and from the same apparent hour angle the events are resolved against:
  const altitude = (when: Date, observer: { latitude: number; longitude: number }): number => {
    const { ra, dec } = getSolarEquatorialCoordinate(when)

    const ha = radians(getApparentHourAngle(when, observer.longitude, ra))

    const φ = radians(observer.latitude)

    const δ = radians(dec)

    const alt = degrees(
      Math.asin(Math.sin(φ) * Math.sin(δ) + Math.cos(φ) * Math.cos(δ) * Math.cos(ha))
    )

    return getCorrectionToHorizontalForRefraction(
      { alt, az: 0 },
      DEFAULT_SURFACE_TEMPERATURE,
      DEFAULT_SURFACE_PRESSURE
    ).alt
  }

  it('should resolve the events at the horizon given, and not at the astronomical horizon', () => {
    // The Sun is at the horizon given by the caller at every event returned, e.g., the -18 events
    // are the astronomical dusk and dawn, and not the sunset and sunrise:
    for (const horizon of [-6, -12, -18]) {
      const { sunrise, sunset } = getSolarTransit(datetime, { latitude, longitude }, horizon)

      expect(sunrise).toBeInstanceOf(Date)
      expect(sunset).toBeInstanceOf(Date)

      if (!sunrise || !sunset) return

      expect(altitude(sunrise, { latitude, longitude })).toBeCloseTo(horizon, 3)
      expect(altitude(sunset, { latitude, longitude })).toBeCloseTo(horizon, 3)
    }
  })

  it('should return the start of the night at astronomical dusk, hours after sunset', () => {
    // For London in December the Sun reaches -18° over two hours after it sets, and so the night
    // starts at ~17:55, and not at the ~15:51 of sunset:
    const london = { latitude: 51.4778, longitude: -0.0015 }

    const { start, end } = getNight(new Date('2021-12-15T00:00:00.000+00:00'), london, -18)

    expect(start?.toISOString()).toBe('2021-12-15T17:55:09.477Z')
    expect(end?.toISOString()).toBe('2021-12-16T05:55:52.428Z')
  })

  it('should return no night where the Sun never reaches the horizon given', () => {
    // At a latitude of 60° at midsummer the Sun only reaches ~-6.5° below the horizon, and so
    // there is no astronomical night to return:
    const { start, end } = getNight(
      new Date('2021-06-21T00:00:00.000+00:00'),
      { latitude: 60, longitude: 0 },
      -18
    )

    expect(start).toBeNull()
    expect(end).toBeNull()
  })

  it('should resolve a day the Sun rises by refraction alone', () => {
    // At Alert at the end of February the Sun stays geometrically below the horizon all day, at a
    // maximum of ~-0.2°, but the refraction lifts its apparent altitude to ~+0.3°, and so it does
    // rise and set. Whether the horizon is reachable is therefore decided from the apparent
    // altitude, and not from the geometric hour angle:
    const { sunrise, noon, sunset } = getSolarTransit(
      new Date('2021-02-28T00:00:00.000+00:00'),
      alert,
      0
    )

    expect(sunrise?.toISOString()).toBe('2021-02-28T15:11:06.681Z')
    expect(noon).toBeInstanceOf(Date)
    expect(sunset?.toISOString()).toBe('2021-02-28T17:36:19.985Z')
  })

  it('should resolve a grazing rise the estimated noon samples on the wrong side of', () => {
    // The generalized transit is a lower accuracy estimate, and so the altitude sampled at it
    // falls short of the true maximum. A horizon between the two is reachable, but only where the
    // culmination is refined before deciding, e.g., a grazing rise shorter than twice the error
    // of the estimate would otherwise be rejected. The horizon is resolved at the time of the
    // test, between the sampled altitude and the true maximum, so that the case holds whatever
    // the accuracy of the estimate:
    const day = new Date('2021-02-28T00:00:00.000+00:00')

    const { noon } = getGeneralizedSolarTransit(day, alert)

    expect(noon).toBeInstanceOf(Date)

    if (!noon) return

    const sampled = altitude(noon, alert)

    let maximum = sampled

    for (let second = -2400; second <= 2400; second += 2) {
      maximum = Math.max(maximum, altitude(new Date(noon.getTime() + second * 1000), alert))
    }

    const horizon = (sampled + maximum) / 2

    const { sunrise, sunset } = getSolarTransit(day, alert, horizon)

    expect(sunrise).toBeInstanceOf(Date)
    expect(sunset).toBeInstanceOf(Date)
  })

  it('should resolve a grazing set the estimated lower culmination samples on the wrong side of', () => {
    // The mirror of the case above, at the lower culmination: the altitude sampled half a solar
    // day from the estimated noon sits above the true minimum, and a horizon between the two is
    // crossed, but only where the lower culmination is refined before deciding:
    const day = new Date('2021-04-08T00:00:00.000+00:00')

    const { noon } = getGeneralizedSolarTransit(day, alert)

    expect(noon).toBeInstanceOf(Date)

    if (!noon) return

    const sampled = altitude(new Date(noon.getTime() + 12 * 3600000), alert)

    let minimum = sampled

    for (let second = -2400; second <= 2400; second += 2) {
      minimum = Math.min(
        minimum,
        altitude(new Date(noon.getTime() + 12 * 3600000 + second * 1000), alert)
      )
    }

    const horizon = (sampled + minimum) / 2

    const { sunrise, sunset } = getSolarTransit(day, alert, horizon)

    expect(sunrise).toBeInstanceOf(Date)
    expect(sunset).toBeInstanceOf(Date)
  })

  it('should return the night for an observer in polar civil night', () => {
    // At a latitude of 78° at midwinter the Sun never rises, but it does cross -18° twice a day,
    // and so the astronomical night has a start and an end, e.g., the observer is not gated on
    // whether the Sun crosses the astronomical horizon:
    const { start, end } = getNight(
      new Date('2021-12-21T00:00:00.000+00:00'),
      { latitude: 78, longitude: 0 },
      -18
    )

    expect(start?.toISOString()).toBe('2021-12-21T16:19:00.518Z')
    expect(end?.toISOString()).toBe('2021-12-22T07:37:45.415Z')
  })
})

/*****************************************************************************************************************/

describe('isNight at the poles', () => {
  it('should return true for an observer in polar night, for whom the Sun never rises', () => {
    // At Alert at midwinter the Sun never crosses the horizon at all, and so it is night all day,
    // e.g., the answer does not depend on a sunrise or a sunset existing to compare against:
    expect(isNight(new Date('2021-12-21T00:00:00.000+00:00'), alert, 0)).toBe(true)
    expect(isNight(new Date('2021-12-21T12:00:00.000+00:00'), alert, 0)).toBe(true)
  })

  it('should return true during polar astronomical night at a twilight horizon', () => {
    // At a latitude of 78° at midwinter the Sun never rises, but it is only below -18° for part
    // of the day, e.g., it is astronomical night at local midnight and not at local noon:
    const observer = { latitude: 78, longitude: 0 }

    expect(isNight(new Date('2021-12-21T00:00:00.000+00:00'), observer, -18)).toBe(true)
    expect(isNight(new Date('2021-12-21T12:00:00.000+00:00'), observer, -18)).toBe(false)
  })

  it('should return false for an observer in perpetual daylight', () => {
    expect(isNight(new Date('2021-06-21T00:00:00.000+00:00'), alert, 0)).toBe(false)
    expect(isNight(new Date('2021-06-21T12:00:00.000+00:00'), alert, 0)).toBe(false)
  })

  it('should resolve an observer at exactly a celestial pole', () => {
    // The altitude of the Sun for an observer at a pole is its declination, which the conversion
    // resolves through its ordinary path, e.g., the guard within it against a cosine of exactly
    // zero does not fire at ±90°, where the cosine is ~6.1e-17. It is polar day at the summer
    // pole and polar night at the winter one, whatever the hour:
    for (const hour of ['00', '12']) {
      expect(
        isNight(new Date(`2021-06-21T${hour}:00:00.000+00:00`), { latitude: 90, longitude: 0 }, 0)
      ).toBe(false)
      expect(
        isNight(new Date(`2021-06-21T${hour}:00:00.000+00:00`), { latitude: -90, longitude: 0 }, 0)
      ).toBe(true)
      expect(
        isNight(new Date(`2021-12-21T${hour}:00:00.000+00:00`), { latitude: 90, longitude: 0 }, 0)
      ).toBe(true)
      expect(
        isNight(new Date(`2021-12-21T${hour}:00:00.000+00:00`), { latitude: -90, longitude: 0 }, 0)
      ).toBe(false)
    }
  })
})

/*****************************************************************************************************************/

describe('getSolarTransit for an observer at a pole', () => {
  // The altitude of the Sun for an observer at a pole is its declination, and so the Sun rises once
  // and sets once in the year, at any time of the day. The reference is the time at which isNight()
  // changes, to the nearest second:
  it.each([
    {
      latitude: 90,
      date: '2021-02-16',
      sunrise: '2021-02-16T22:42:12Z'
    },
    {
      latitude: -90,
      date: '2022-08-21',
      sunrise: '2022-08-21T13:33:40Z'
    }
  ])(
    'should return the sunrise after the transit on $date at a latitude of $latitude°',
    ({ latitude, date, sunrise }) => {
      const transit = getSolarTransit(new Date(date), { latitude, longitude: 0 })

      expect(transit.sunrise).toBeInstanceOf(Date)
      expect(transit.sunrise?.getTime()).toBeCloseTo(new Date(sunrise).getTime(), -4)
      expect(transit.noon).toBeInstanceOf(Date)
      expect(transit.sunset).toBeNull()
    }
  )

  it.each([
    {
      latitude: 90,
      date: '2023-10-25',
      sunset: '2023-10-25T04:49:33Z'
    },
    {
      latitude: -90,
      date: '2021-04-21',
      sunset: '2021-04-21T09:47:48Z'
    }
  ])(
    'should return the sunset before the transit on $date at a latitude of $latitude°',
    ({ latitude, date, sunset }) => {
      const transit = getSolarTransit(new Date(date), { latitude, longitude: 0 })

      expect(transit.sunrise).toBeNull()
      expect(transit.noon).toBeInstanceOf(Date)
      expect(transit.sunset).toBeInstanceOf(Date)
      expect(transit.sunset?.getTime()).toBeCloseTo(new Date(sunset).getTime(), -4)
    }
  )
})

/*****************************************************************************************************************/

describe('getSolarTransit for an elevated observer', () => {
  it('should return an earlier sunrise and a later sunset than at sea level', () => {
    // The local horizon of an elevated observer is depressed below the astronomical horizon, and
    // so the Sun crosses it earlier at sunrise, and later at sunset:
    const sea = getSolarTransit(datetime, { latitude, longitude }, 0)

    const elevated = getSolarTransit(datetime, { latitude, longitude, elevation: 4000 }, 0)

    expect(elevated.sunrise?.getTime()).toBeLessThan(sea.sunrise?.getTime() as number)
    expect(elevated.sunset?.getTime()).toBeGreaterThan(sea.sunset?.getTime() as number)
  })
})

/*****************************************************************************************************************/

describe('perpetual daylight and perpetual night', () => {
  it('should return a null solar transit for an observer in perpetual daylight', () => {
    const { sunrise, noon, sunset } = getSolarTransit(
      new Date('2021-06-21T00:00:00.000+00:00'),
      alert,
      0
    )

    expect(sunrise).toBeNull()
    expect(noon).toBeNull()
    expect(sunset).toBeNull()
  })

  it('should return a null night for an observer in perpetual daylight', () => {
    const { start, end } = getNight(new Date('2021-06-21T00:00:00.000+00:00'), alert)

    expect(start).toBeNull()
    expect(end).toBeNull()
  })

  it('should return a null night for an observer in perpetual night', () => {
    const { start, end } = getNight(new Date('2021-12-21T00:00:00.000+00:00'), alert)

    expect(start).toBeNull()
    expect(end).toBeNull()
  })
})

/*****************************************************************************************************************/
