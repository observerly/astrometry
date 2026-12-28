/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/epoch
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { describe, expect, it } from 'vitest'

/*****************************************************************************************************************/

import {
  convertEquatorialToHorizontal,
  doesBodyRiseOrSet,
  type EquatorialCoordinate,
  type GeographicCoordinate,
  getBodyNextRise,
  getBodyNextSet,
  getBodyTransit,
  isBodyAboveHorizon,
  isBodyCircumpolar,
  isBodyVisible,
  isBodyVisibleForNight,
  type Transit
} from '../src'

/*****************************************************************************************************************/

// For testing we need to specify a date because most calculations are
// differential w.r.t a time component. We set it to the author's birthday:
const datetime = new Date('2021-05-14T00:00:00.000+00:00')

// For testing we will fix the latitude to be Manua Kea, Hawaii, US
const latitude = 19.820611

// For testing we will fix the longitude to be Manua Kea, Hawaii, US:
const longitude = -155.468094

// For testing
const polaris: EquatorialCoordinate = { ra: 37.95456, dec: 89.264108 }

// For testing
const betelgeuse: EquatorialCoordinate = { ra: 88.7929583, dec: 7.4070639 }

// For testings
const sigmaOctantis: EquatorialCoordinate = { ra: 21.07875, dec: -88.9569444 }

/*****************************************************************************************************************/

describe('isBodyCircumpolar', () => {
  it('should be defined', () => {
    expect(isBodyCircumpolar).toBeDefined()
  })

  it('should return true for northerm hemisphere circumpolar objects', () => {
    expect(
      isBodyCircumpolar(
        {
          latitude,
          longitude
        },
        polaris,
        0
      )
    ).toBe(true)
  })

  it('should return false for northerm hemisphere non-circumpolar objects', () => {
    expect(
      isBodyCircumpolar(
        {
          latitude,
          longitude
        },
        sigmaOctantis,
        0
      )
    ).toBe(false)
  })

  it('should return true for southern hemisphere circumpolar objects', () => {
    expect(
      isBodyCircumpolar(
        {
          latitude: -latitude,
          longitude
        },
        sigmaOctantis,
        0
      )
    ).toBe(true)
  })

  it('should return false for southern hemisphere non-circumpolar objects', () => {
    expect(
      isBodyCircumpolar(
        {
          latitude: -latitude,
          longitude
        },
        polaris,
        0
      )
    ).toBe(false)
  })

  it('should return false for an object that does set below the horizon', () => {
    expect(
      isBodyCircumpolar(
        {
          latitude,
          longitude
        },
        betelgeuse,
        0
      )
    ).toBe(false)
  })

  it('should return false for an object that does not set below the horizon', () => {
    expect(
      isBodyCircumpolar(
        {
          latitude: -latitude,
          longitude
        },
        betelgeuse,
        0
      )
    ).toBe(false)
  })

  it('should determine the hemisphere of the observer from their latitude, and not from the horizon', () => {
    // For an observer just south of the equator, σ Octantis never sets below a
    // horizon of -6°, e.g., it is circumpolar, despite the observer's latitude
    // being greater than the horizon:
    expect(
      isBodyCircumpolar(
        {
          latitude: -3,
          longitude
        },
        sigmaOctantis,
        -6
      )
    ).toBe(true)
  })

  it('should return true for a northern hemisphere object that stays above the observer horizon', () => {
    // Polaris is at its lowest at an altitude of latitude + dec - 90 ≈ 19.1° for
    // the observer, and so it never sets below a horizon of 15°:
    expect(
      isBodyCircumpolar(
        {
          latitude,
          longitude
        },
        polaris,
        15
      )
    ).toBe(true)
  })

  it('should return false for a northern hemisphere object that sets below the observer horizon', () => {
    // Polaris is at its lowest at an altitude of latitude + dec - 90 ≈ 19.1° for
    // the observer, and so it does set below a horizon of 30°:
    expect(
      isBodyCircumpolar(
        {
          latitude,
          longitude
        },
        polaris,
        30
      )
    ).toBe(false)
  })

  it('should return true for a southern hemisphere object that stays above the observer horizon', () => {
    // σ Octantis is at its lowest at an altitude of ~18.8° for the observer, and
    // so it never sets below a horizon of 15°:
    expect(
      isBodyCircumpolar(
        {
          latitude: -latitude,
          longitude
        },
        sigmaOctantis,
        15
      )
    ).toBe(true)
  })

  it('should return true for an object that circles the pole of the opposite hemisphere to the observer', () => {
    // For an observer on the equator, the south celestial pole lies on the horizon, and so an
    // object 5° from it stays within 5° of the horizon, and never sets below one depressed to -12°,
    // e.g., it is circumpolar for the observer despite circling the pole of the other hemisphere:
    expect(
      isBodyCircumpolar(
        {
          latitude: 0,
          longitude
        },
        { ra: 100, dec: -85 },
        -12
      )
    ).toBe(true)
  })

  it('should return true for a southern object that never sets for a northern observer at a depressed horizon', () => {
    // The object reaches an altitude of -10° at its lower culmination, and so it never sets below a
    // horizon that is depressed to -12°:
    expect(
      isBodyCircumpolar(
        {
          latitude: 5,
          longitude
        },
        { ra: 100, dec: -85 },
        -12
      )
    ).toBe(true)
  })

  it('should return false for an object of the opposite hemisphere that does set below the observer horizon', () => {
    // The object reaches an altitude of -50° at its lower culmination, and so it does set below a
    // horizon that is depressed to -12°:
    expect(
      isBodyCircumpolar(
        {
          latitude: 45,
          longitude
        },
        { ra: 100, dec: -85 },
        -12
      )
    ).toBe(false)
  })

  it('should return false for a southern hemisphere object that sets below the observer horizon', () => {
    // σ Octantis is at its lowest at an altitude of ~18.8° for the observer, and
    // so it does set below a horizon of 20°:
    expect(
      isBodyCircumpolar(
        {
          latitude: -latitude,
          longitude
        },
        sigmaOctantis,
        20
      )
    ).toBe(false)
  })
})

/*****************************************************************************************************************/

describe('isBodyVisible', () => {
  it('should be defined', () => {
    expect(isBodyVisible).toBeDefined()
  })

  it('should return true for a northerm hemisphere object for a postivie latitude', () => {
    expect(
      isBodyVisible(
        {
          latitude,
          longitude
        },
        betelgeuse,
        0
      )
    ).toBe(true)
  })

  it('should return false for a southern hemisphere object for a postivie latitude', () => {
    expect(
      isBodyVisible(
        {
          latitude,
          longitude
        },
        sigmaOctantis,
        0
      )
    ).toBe(false)
  })

  it('should return true for a southern hemisphere object for a negative latitude', () => {
    expect(
      isBodyVisible(
        {
          latitude: -latitude,
          longitude
        },
        betelgeuse,
        0
      )
    ).toBe(true)
  })

  it('should return false for a northerm hemisphere object for a negative latitude', () => {
    expect(
      isBodyVisible(
        {
          latitude: -latitude,
          longitude
        },
        polaris,
        0
      )
    ).toBe(false)
  })
})

/*****************************************************************************************************************/

describe('isBodyAboveHorizon', () => {
  it('should be defined', () => {
    expect(isBodyAboveHorizon).toBeDefined()
  })

  it('should return true for a northerm hemisphere object for a postivie latitude', () => {
    expect(
      isBodyAboveHorizon(
        datetime,
        {
          latitude,
          longitude
        },
        betelgeuse,
        0
      )
    ).toBe(true)
  })

  it('should return false for a southern hemisphere object for a postivie latitude', () => {
    expect(
      isBodyAboveHorizon(
        datetime,
        {
          latitude,
          longitude
        },
        sigmaOctantis,
        0
      )
    ).toBe(false)
  })

  it('should return true for a southern hemisphere object for a negative latitude', () => {
    expect(
      isBodyAboveHorizon(
        datetime,
        {
          latitude: -latitude,
          longitude
        },
        betelgeuse,
        0
      )
    ).toBe(true)
  })

  it('should return false for a northerm hemisphere object for a negative latitude', () => {
    expect(
      isBodyAboveHorizon(
        datetime,
        {
          latitude: -latitude,
          longitude
        },
        polaris,
        0
      )
    ).toBe(false)
  })
})

/*****************************************************************************************************************/

describe('isBodyAboveHorizon for an elevated observer', () => {
  it('should see an object below the astronomical horizon that is above the depressed horizon', () => {
    // The local horizon of an observer at the elevation of Mauna Kea is depressed by ~1.9°, and so
    // an object at an altitude of -1° is above their local horizon, and below the horizon of an
    // observer at sea level:
    const target = { alt: -1, az: 90 }

    expect(isBodyAboveHorizon(datetime, { latitude, longitude, elevation: 4207 }, target, 0)).toBe(
      true
    )

    expect(isBodyAboveHorizon(datetime, { latitude, longitude }, target, 0)).toBe(false)
  })

  it('should not see an object below the depressed horizon', () => {
    const target = { alt: -3, az: 90 }

    expect(isBodyAboveHorizon(datetime, { latitude, longitude, elevation: 4207 }, target, 0)).toBe(
      false
    )
  })
})

/*****************************************************************************************************************/

describe('isBodyVisible and isBodyCircumpolar for an elevated observer', () => {
  it('should see an object whose culmination is below the horizon but above the depressed horizon', () => {
    // The object culminates at an altitude of ~29° for the observer, e.g., below a horizon of 30°,
    // but above the horizon of 30° as depressed by ~1.9° for the elevation of Mauna Kea:
    const target = { ra: 0, dec: latitude - 61 }

    expect(isBodyVisible({ latitude, longitude, elevation: 4207 }, target, 30)).toBe(true)

    expect(isBodyVisible({ latitude, longitude }, target, 30)).toBe(false)
  })

  it('should resolve an object as circumpolar when its lower culmination stays above the depressed horizon', () => {
    // Polaris is at its lowest at an altitude of ~19.1° for the observer, e.g., below a horizon of
    // 20°, but above the horizon of 20° as depressed for the elevation of Mauna Kea:
    expect(isBodyCircumpolar({ latitude, longitude, elevation: 4207 }, polaris, 20)).toBe(true)

    expect(isBodyCircumpolar({ latitude, longitude }, polaris, 20)).toBe(false)
  })

  it('should agree with isBodyAboveHorizon for an object above the depressed horizon alone', () => {
    // The object culminates at an altitude of ~-1°, e.g., below the astronomical horizon, and
    // above the depressed horizon of the elevated observer. Both predicates agree that it is
    // visible for the elevated observer, and that it is not for an observer at sea level:
    const target = { ra: 0, dec: latitude - 91 }

    const elevated = { latitude, longitude, elevation: 4207 }

    expect(isBodyVisible(elevated, target, 0)).toBe(true)
    expect(isBodyAboveHorizon(datetime, elevated, { alt: -1, az: 90 }, 0)).toBe(true)

    expect(isBodyVisible({ latitude, longitude }, target, 0)).toBe(false)
    expect(isBodyAboveHorizon(datetime, { latitude, longitude }, { alt: -1, az: 90 }, 0)).toBe(
      false
    )
  })
})

/*****************************************************************************************************************/

describe('doesBodyRiseOrSet', () => {
  it('should be defined', () => {
    expect(doesBodyRiseOrSet).toBeDefined()
  })

  it('should return transit parameters for a northerm hemisphere object for a postive latitude', () => {
    expect(
      doesBodyRiseOrSet(
        {
          latitude,
          longitude
        },
        betelgeuse
      )
    ).toEqual({
      Ar: 0.13703602843777568,
      H1: 0.0468566839757921
    })
  })

  it('should return false for a nothern hemisphere object for a negative latitude', () => {
    expect(
      doesBodyRiseOrSet(
        {
          latitude: -85,
          longitude
        },
        polaris
      )
    ).toBe(false)
  })

  it('should return false for a body whose transit parameters are not finite', () => {
    // The transit parameters are not resolvable for an object at a pole, for an observer at a pole,
    // or for a horizon that is not a finite altitude, and so the body neither rises nor sets:
    expect(doesBodyRiseOrSet({ latitude, longitude }, { ra: 0, dec: 90 })).toBe(false)

    expect(doesBodyRiseOrSet({ latitude: 90, longitude }, { ra: 0, dec: 20 }, 15)).toBe(false)

    expect(doesBodyRiseOrSet({ latitude, longitude }, betelgeuse, Number.POSITIVE_INFINITY)).toBe(
      false
    )

    expect(doesBodyRiseOrSet({ latitude, longitude }, betelgeuse, Number.NaN)).toBe(false)

    expect(doesBodyRiseOrSet({ latitude, longitude }, { ra: 0, dec: Number.NaN })).toBe(false)

    expect(doesBodyRiseOrSet({ latitude: Number.NaN, longitude }, betelgeuse)).toBe(false)
  })

  // The altitude of a body does not change through the day for an observer at exactly either pole,
  // or for a body at exactly either celestial pole, and so a body that lies at exactly the horizon
  // stays there, and never crosses it:
  it.each([
    {
      latitude: 90,
      dec: 0,
      horizon: 0
    },
    {
      latitude: -90,
      dec: 0,
      horizon: 0
    },
    {
      latitude: 90,
      dec: 5,
      horizon: 5
    },
    {
      latitude: -90,
      dec: -5,
      horizon: 5
    },
    {
      latitude: 0,
      dec: 90,
      horizon: 0
    },
    {
      latitude: 0,
      dec: -90,
      horizon: 0
    }
  ])(
    'should return false for a body that stays at a horizon of $horizon° for a latitude of $latitude° and a declination of $dec°',
    ({ latitude, dec, horizon }) => {
      expect(doesBodyRiseOrSet({ latitude, longitude }, { ra: 0, dec }, horizon)).toBe(false)
    }
  )

  it('should return transit parameters for a body close to the celestial pole that does cross the horizon', () => {
    // A body at a declination of 89.9° circles the celestial pole at 0.1°, and so it does cross the
    // horizon of an observer on the equator, for whom the pole is at the horizon:
    expect(doesBodyRiseOrSet({ latitude: 0, longitude }, { ra: 0, dec: 89.9 })).not.toBe(false)
  })
})

/*****************************************************************************************************************/

// The number of sidereal hours for which a body is above the horizon of the observer, e.g., the
// arc it traces between rise and set, which wraps at 24 hours of local sidereal time:
const arc = ({ LSTr, LSTs }: Transit): number => (LSTs - LSTr + 24) % 24

describe('getBodyTransit', () => {
  it('should be defined', () => {
    expect(getBodyTransit).toBeDefined()
  })

  it('should return transit parameters for a northerm hemisphere object for a postive latitude', () => {
    const transit = getBodyTransit(
      {
        latitude,
        longitude
      },
      betelgeuse
    )

    if (!transit) {
      expect(transit).toBeDefined()
      return
    }

    const { LSTr, LSTs, R, S } = transit

    expect(LSTr).toBe(23.740485646638913)
    expect(LSTs).toBe(12.098575460027751)
    expect(R).toBeCloseTo(82.12362992591511)
    expect(S).toBeCloseTo(277.8763700740849)
  })

  it('should resolve the transit at the horizon given by the caller', () => {
    // The body spends less of the day above a horizon that is raised above the astronomical
    // horizon, and it rises and sets further to the north for an observer in the northern
    // hemisphere:
    const astronomical = getBodyTransit({ latitude, longitude }, betelgeuse, 0)

    const raised = getBodyTransit({ latitude, longitude }, betelgeuse, 15)

    if (!astronomical || !raised) {
      expect(astronomical).toBeDefined()
      expect(raised).toBeDefined()
      return
    }

    expect(arc(raised)).toBeLessThan(arc(astronomical))

    expect(raised.R).toBeCloseTo(87.40427669101626)
    expect(raised.S).toBeCloseTo(272.5957233089837)
  })

  it('should resolve the transit at the depressed horizon of an elevated observer', () => {
    // The local horizon of an elevated observer is depressed below the astronomical horizon, and so
    // the body rises earlier, and sets later, than it does at sea level, and therefore spends more
    // of the day above the horizon:
    const sea = getBodyTransit({ latitude, longitude }, betelgeuse, 0)

    const summit = getBodyTransit({ latitude, longitude, elevation: 4000 }, betelgeuse, 0)

    if (!sea || !summit) {
      expect(sea).toBeDefined()
      expect(summit).toBeDefined()
      return
    }

    expect(arc(summit)).toBeGreaterThan(arc(sea))
  })

  it('should return undefined for a body that never reaches the horizon given by the caller', () => {
    // Betelgeuse culminates at an altitude of ~77.6° for the observer, and so it never reaches a
    // horizon of 80°:
    expect(getBodyTransit({ latitude, longitude }, betelgeuse, 80)).toBeUndefined()
  })

  it('should return undefined, and never a transit that is not a finite time, for a body whose transit parameters are not resolvable', () => {
    expect(getBodyTransit({ latitude, longitude }, { ra: 0, dec: Number.NaN })).toBeUndefined()

    expect(getBodyTransit({ latitude: Number.NaN, longitude }, betelgeuse)).toBeUndefined()

    expect(getBodyTransit({ latitude, longitude }, betelgeuse, Number.NaN)).toBeUndefined()
  })

  // A body that stays at exactly the horizon all day has no time of rise or of set to return:
  it.each([
    {
      latitude: 90,
      dec: 0,
      horizon: 0
    },
    {
      latitude: -90,
      dec: 0,
      horizon: 0
    },
    {
      latitude: 90,
      dec: 5,
      horizon: 5
    },
    {
      latitude: -90,
      dec: -5,
      horizon: 5
    },
    {
      latitude: 0,
      dec: 90,
      horizon: 0
    },
    {
      latitude: 0,
      dec: -90,
      horizon: 0
    }
  ])(
    'should return undefined for a body that stays at a horizon of $horizon° for a latitude of $latitude° and a declination of $dec°',
    ({ latitude, dec, horizon }) => {
      expect(getBodyTransit({ latitude, longitude }, { ra: 0, dec }, horizon)).toBeUndefined()
    }
  )
})

/*****************************************************************************************************************/

describe('getBodyNextRise', () => {
  it('should be defined', () => {
    expect(getBodyNextRise).toBeDefined()
  })

  it('should return transit parameters for a northerm hemisphere object for a postive latitude', () => {
    const rise = getBodyNextRise(
      new Date('2021-05-14T21:00:00.000+00:00'),
      {
        latitude,
        longitude
      },
      betelgeuse
    )

    expect(rise).toBeDefined()
    expect(rise).not.toBeFalsy()
    expect(rise).not.toBe(true)

    if (!rise) {
      expect(rise).toBeDefined()
      return
    }

    const { GST, LST, az, datetime: d } = rise

    expect(GST).toBe(10.105025246638917)
    expect(LST).toBe(23.740485646638913)
    expect(az).toBeCloseTo(82.12362992591511)

    expect(d).toStrictEqual(new Date('2021-05-15T18:31:28.582Z'))
  })

  it('should rise at the horizon given by the caller', () => {
    const rise = getBodyNextRise(
      datetime,
      {
        latitude,
        longitude
      },
      betelgeuse,
      15
    )

    // The body both rises and sets at the horizon given, and so a boolean, which reports that it
    // either never rises or never sets, is a failure and not a case to be skipped over:
    expect(typeof rise).not.toBe('boolean')

    if (typeof rise === 'boolean') {
      return
    }

    // The body is at the horizon given by the caller, and not at the astronomical horizon, at the
    // time of rise returned:
    const { alt, az } = convertEquatorialToHorizontal(
      rise.datetime,
      { latitude, longitude },
      betelgeuse
    )

    expect(alt).toBeCloseTo(15, 2)

    // The azimuth of the transit is resolved against the mean sidereal time, whereas the conversion
    // takes the hour angle against the apparent sidereal time, and so the two differ by the equation
    // of the equinoxes, e.g., by up to ~1 second of time in hour angle:
    expect(az).toBeCloseTo(rise.az, 2)

    expect(rise.datetime).toStrictEqual(new Date('2021-05-14T19:39:17.990Z'))
  })

  it('should rise earlier for an elevated observer than it does at sea level', () => {
    // The local horizon of an elevated observer is depressed below the astronomical horizon, and so
    // the body crosses it earlier at rise:
    const sea = getBodyNextRise(datetime, { latitude, longitude }, betelgeuse, 0)

    const summit = getBodyNextRise(
      datetime,
      { latitude, longitude, elevation: 4000 },
      betelgeuse,
      0
    )

    if (typeof sea === 'boolean' || typeof summit === 'boolean') {
      expect(typeof sea).toBe('object')
      expect(typeof summit).toBe('object')
      return
    }

    expect(summit.datetime.getTime()).toBeLessThan(sea.datetime.getTime())
  })

  it('should return transit parameters for a souther hemisphere object for a postive latitude', () => {
    const rise = getBodyNextRise(
      new Date('2021-10-01T21:00:00.000+00:00'),
      {
        latitude: -latitude,
        longitude
      },
      betelgeuse
    )

    expect(rise).toBeDefined()
    expect(rise).not.toBeFalsy()
    expect(rise).not.toBe(true)

    if (typeof rise === 'boolean') return

    const { GST, LST, az, datetime: d } = rise

    expect(GST).toBe(10.46311506002775)
    expect(LST).toBe(0.09857546002774953)
    expect(az).toBeCloseTo(82.12362992591511)

    expect(d).toStrictEqual(new Date('2021-10-02T09:42:26.860Z'))
  })

  it('should return false, and not recurse indefinitely, for an object that has no transit', () => {
    // The object circles the south celestial pole, which lies on the horizon of an observer at the
    // equator, and so it stays within 5° of the horizon and never crosses one that is depressed to
    // -12°. It is therefore visible at culmination, but has no transit for the observer on any day:
    expect(
      getBodyNextRise(
        datetime,
        {
          latitude: 0,
          longitude
        },
        { ra: 100, dec: -85 },
        -12
      )
    ).toBe(false)
  })

  describe('for a body that rises twice within the same day of UTC', () => {
    const observer = { latitude, longitude }

    // A sidereal day is ~3 minutes 56 seconds shorter than a day of UTC, and so a body that rises
    // within that time of 0h UTC rises a second time before the day is out. The body here first
    // rises at 00:00:41.404 UTC, and again one sidereal day later, at 23:56:45.494 UTC:
    const target: EquatorialCoordinate = { ra: 169.35, dec: 7.407064 }

    it('should return the first rise of the day where it is yet to occur', () => {
      const rise = getBodyNextRise(datetime, observer, target)

      expect(typeof rise).not.toBe('boolean')

      if (typeof rise === 'boolean') {
        return
      }

      expect(rise.datetime).toStrictEqual(new Date('2021-05-14T00:00:41.302Z'))
    })

    it('should return the first rise of the day at the instant of that rise', () => {
      const rise = getBodyNextRise(new Date('2021-05-14T00:00:41.302Z'), observer, target)

      expect(typeof rise).not.toBe('boolean')

      if (typeof rise === 'boolean') {
        return
      }

      expect(rise.datetime).toStrictEqual(new Date('2021-05-14T00:00:41.302Z'))
    })

    it('should return the second rise of the day once the first has occurred', () => {
      const rise = getBodyNextRise(new Date('2021-05-14T00:01:41.404Z'), observer, target)

      expect(typeof rise).not.toBe('boolean')

      if (typeof rise === 'boolean') {
        return
      }

      expect(rise.datetime).toStrictEqual(new Date('2021-05-14T23:56:45.392Z'))
    })

    it('should return the second rise of the day one sidereal day after the first', () => {
      const first = getBodyNextRise(datetime, observer, target)

      const second = getBodyNextRise(new Date('2021-05-14T12:00:00.000Z'), observer, target)

      expect(typeof first).not.toBe('boolean')
      expect(typeof second).not.toBe('boolean')

      if (typeof first === 'boolean' || typeof second === 'boolean') {
        return
      }

      // The sidereal day is ~86,164.0905 seconds:
      expect(second.datetime.getTime() - first.datetime.getTime()).toBe(86164090)
    })

    it('should return the same sidereal time and azimuth for both of the rises of the day', () => {
      const first = getBodyNextRise(datetime, observer, target)

      const second = getBodyNextRise(new Date('2021-05-14T12:00:00.000Z'), observer, target)

      expect(typeof first).not.toBe('boolean')
      expect(typeof second).not.toBe('boolean')

      if (typeof first === 'boolean' || typeof second === 'boolean') {
        return
      }

      expect(second.LST).toBe(first.LST)
      expect(second.GST).toBe(first.GST)
      expect(second.az).toBe(first.az)
    })

    it('should return the second rise of the day at the instant of that rise', () => {
      const rise = getBodyNextRise(new Date('2021-05-14T23:56:45.392Z'), observer, target)

      expect(typeof rise).not.toBe('boolean')

      if (typeof rise === 'boolean') {
        return
      }

      expect(rise.datetime).toStrictEqual(new Date('2021-05-14T23:56:45.392Z'))
    })

    it('should return the body at the horizon at the second rise of the day', () => {
      const rise = getBodyNextRise(new Date('2021-05-14T00:01:41.404Z'), observer, target)

      expect(typeof rise).not.toBe('boolean')

      if (typeof rise === 'boolean') {
        return
      }

      const { alt, az } = convertEquatorialToHorizontal(rise.datetime, observer, target)

      expect(alt).toBeCloseTo(0, 1)
      expect(az).toBeCloseTo(rise.az, 1)
    })

    it('should return the rise of the following day once both rises of the day have occurred', () => {
      const rise = getBodyNextRise(new Date('2021-05-14T23:58:00.000Z'), observer, target)

      expect(typeof rise).not.toBe('boolean')

      if (typeof rise === 'boolean') {
        return
      }

      expect(rise.datetime).toStrictEqual(new Date('2021-05-15T23:52:49.483Z'))
    })

    it('should not modify the datetime given by the caller', () => {
      const when = new Date('2021-05-14T00:01:41.404Z')

      getBodyNextRise(when, observer, target)

      expect(when).toStrictEqual(new Date('2021-05-14T00:01:41.404Z'))
    })

    it('should never return a rise that is more than a sidereal day away for any minute of the day', () => {
      for (let minute = 0; minute < 1440; minute++) {
        const when = new Date(datetime.getTime() + minute * 60000)

        const rise = getBodyNextRise(when, observer, target)

        expect(typeof rise).not.toBe('boolean')

        if (typeof rise === 'boolean') {
          return
        }

        const wait = rise.datetime.getTime() - when.getTime()

        expect(wait).toBeGreaterThanOrEqual(0)
        // The body rises once every sidereal day of ~86,164.0905 seconds, and so the next rise is
        // never further away than that, to within a second:
        expect(wait).toBeLessThanOrEqual(86165000)
      }
    })
  })

  it('should never return a rise that is more than a sidereal day away for any body or observer', () => {
    for (const latitude of [-45, 0, 19.820611, 52]) {
      for (const longitude of [-155.468094, 0, 120]) {
        for (let ra = 0; ra < 360; ra += 5) {
          for (let hour = 0; hour < 24; hour++) {
            const when = new Date(datetime.getTime() + hour * 3600000)

            const rise = getBodyNextRise(when, { latitude, longitude }, { ra, dec: 7.407064 })

            expect(typeof rise).not.toBe('boolean')

            if (typeof rise === 'boolean') {
              return
            }

            const wait = rise.datetime.getTime() - when.getTime()

            expect(wait).toBeGreaterThanOrEqual(0)
            expect(wait).toBeLessThanOrEqual(86165000)
          }
        }
      }
    }
  })
})

/*****************************************************************************************************************/

describe('getBodyNextSet', () => {
  it('should be defined', () => {
    expect(getBodyNextSet).toBeDefined()
  })

  it('should return transit parameters for a northerm hemisphere object for a postive latitude', () => {
    const set = getBodyNextSet(
      new Date('2021-05-14T07:00:00.000+00:00'),
      {
        latitude,
        longitude
      },
      betelgeuse
    )

    expect(set).toBeDefined()
    expect(set).not.toBeFalsy()
    expect(set).not.toBe(true)

    if (typeof set === 'boolean') return

    const { GST, LST, az, datetime: d } = set

    expect(GST).toBe(22.463115060027754)
    expect(LST).toBe(12.098575460027751)
    expect(az).toBeCloseTo(277.8763700740849)

    expect(d).toStrictEqual(new Date('2021-05-15T06:54:52.140Z'))
  })

  it('should set at the horizon given by the caller', () => {
    const set = getBodyNextSet(
      new Date('2021-05-14T07:00:00.000+00:00'),
      {
        latitude,
        longitude
      },
      betelgeuse,
      15
    )

    // The body both rises and sets at the horizon given, and so a boolean, which reports that it
    // either never rises or never sets, is a failure and not a case to be skipped over:
    expect(typeof set).not.toBe('boolean')

    if (typeof set === 'boolean') {
      return
    }

    // The body is at the horizon given by the caller, and not at the astronomical horizon, at the
    // time of set returned:
    const { alt, az } = convertEquatorialToHorizontal(
      set.datetime,
      { latitude, longitude },
      betelgeuse
    )

    expect(alt).toBeCloseTo(15, 2)

    // The azimuth of the transit is resolved against the mean sidereal time, whereas the conversion
    // takes the hour angle against the apparent sidereal time, and so the two differ by the equation
    // of the equinoxes, e.g., by up to ~1 second of time in hour angle:
    expect(az).toBeCloseTo(set.az, 2)

    expect(set.datetime).toStrictEqual(new Date('2021-05-15T05:50:58.642Z'))
  })

  it('should return no set, and not recurse indefinitely, for an object that has no transit', () => {
    // The object circles the south celestial pole, which lies on the horizon of an observer at the
    // equator, and so it stays within 5° of the horizon and never crosses one that is depressed to
    // -12°. It is therefore always above that horizon, and so it never sets:
    expect(
      getBodyNextSet(
        datetime,
        {
          latitude: 0,
          longitude
        },
        { ra: 100, dec: -85 },
        -12
      )
    ).toBe(false)
  })

  it('should return no set for a visible object that has no transit at its horizon', () => {
    // At a latitude of -89° the object is neither circumpolar nor never visible, but it does not
    // resolve a transit at the horizon given, e.g., there is no set to return:
    const set = getBodyNextSet(datetime, { latitude: -89, longitude: 0 }, { ra: 100, dec: -1 }, 0)

    expect(set).toBe(false)
  })

  it('should return no set for a circumpolar object', () => {
    // Polaris is circumpolar for an observer at a northern latitude, e.g., it is always above the
    // horizon, and so it never sets:
    const set = getBodyNextSet(datetime, { latitude: 60, longitude: 0 }, polaris)

    expect(set).toBe(false)
  })

  it('should return no set for an object that is never visible', () => {
    // Sigma Octantis circles the south celestial pole, and so it never rises for an observer at a
    // northern latitude, e.g., it is never above the horizon, and so it never sets either:
    const set = getBodyNextSet(datetime, { latitude: 60, longitude: 0 }, sigmaOctantis)

    expect(set).toBe(false)
  })

  it('should not return a set that carries no datetime', () => {
    // A body that never sets is returned as false, and not as a return that is otherwise truthy,
    // and so a caller may take any truthy return to be a set and read the datetime from it:
    for (const target of [polaris, sigmaOctantis, betelgeuse]) {
      const set = getBodyNextSet(datetime, { latitude: 60, longitude: 0 }, target)

      if (set) {
        expect(set.datetime).toBeInstanceOf(Date)
      }
    }
  })

  describe('for a body that sets twice within the same day of UTC', () => {
    const observer = { latitude, longitude }

    // A sidereal day is ~3 minutes 56 seconds shorter than a day of UTC, and so a body that sets
    // within that time of 0h UTC sets a second time before the day is out. The body here first
    // sets at 00:00:34.546 UTC, and again one sidereal day later, at 23:56:38.636 UTC:
    const target: EquatorialCoordinate = { ra: 343.95, dec: 7.407064 }

    it('should return the first set of the day where it is yet to occur', () => {
      const set = getBodyNextSet(datetime, observer, target)

      expect(typeof set).not.toBe('boolean')

      if (typeof set === 'boolean') {
        return
      }

      expect(set.datetime).toStrictEqual(new Date('2021-05-14T00:00:34.444Z'))
    })

    it('should return the first set of the day at the instant of that set', () => {
      const set = getBodyNextSet(new Date('2021-05-14T00:00:34.444Z'), observer, target)

      expect(typeof set).not.toBe('boolean')

      if (typeof set === 'boolean') {
        return
      }

      expect(set.datetime).toStrictEqual(new Date('2021-05-14T00:00:34.444Z'))
    })

    it('should return the second set of the day once the first has occurred', () => {
      const set = getBodyNextSet(new Date('2021-05-14T00:01:34.546Z'), observer, target)

      expect(typeof set).not.toBe('boolean')

      if (typeof set === 'boolean') {
        return
      }

      expect(set.datetime).toStrictEqual(new Date('2021-05-14T23:56:38.534Z'))
    })

    it('should return the second set of the day one sidereal day after the first', () => {
      const first = getBodyNextSet(datetime, observer, target)

      const second = getBodyNextSet(new Date('2021-05-14T12:00:00.000Z'), observer, target)

      expect(typeof first).not.toBe('boolean')
      expect(typeof second).not.toBe('boolean')

      if (typeof first === 'boolean' || typeof second === 'boolean') {
        return
      }

      // The sidereal day is ~86,164.0905 seconds:
      expect(second.datetime.getTime() - first.datetime.getTime()).toBe(86164090)
    })

    it('should return the same sidereal time and azimuth for both of the sets of the day', () => {
      const first = getBodyNextSet(datetime, observer, target)

      const second = getBodyNextSet(new Date('2021-05-14T12:00:00.000Z'), observer, target)

      expect(typeof first).not.toBe('boolean')
      expect(typeof second).not.toBe('boolean')

      if (typeof first === 'boolean' || typeof second === 'boolean') {
        return
      }

      expect(second.LST).toBe(first.LST)
      expect(second.GST).toBe(first.GST)
      expect(second.az).toBe(first.az)
    })

    it('should return the second set of the day at the instant of that set', () => {
      const set = getBodyNextSet(new Date('2021-05-14T23:56:38.534Z'), observer, target)

      expect(typeof set).not.toBe('boolean')

      if (typeof set === 'boolean') {
        return
      }

      expect(set.datetime).toStrictEqual(new Date('2021-05-14T23:56:38.534Z'))
    })

    it('should return the body at the horizon at the second set of the day', () => {
      const set = getBodyNextSet(new Date('2021-05-14T00:01:34.546Z'), observer, target)

      expect(typeof set).not.toBe('boolean')

      if (typeof set === 'boolean') {
        return
      }

      const { alt, az } = convertEquatorialToHorizontal(set.datetime, observer, target)

      expect(alt).toBeCloseTo(0, 1)
      expect(az).toBeCloseTo(set.az, 1)
    })

    it('should return the set of the following day once both sets of the day have occurred', () => {
      const set = getBodyNextSet(new Date('2021-05-14T23:58:00.000Z'), observer, target)

      expect(typeof set).not.toBe('boolean')

      if (typeof set === 'boolean') {
        return
      }

      expect(set.datetime).toStrictEqual(new Date('2021-05-15T23:52:42.625Z'))
    })

    it('should not modify the datetime given by the caller', () => {
      const when = new Date('2021-05-14T00:01:34.546Z')

      getBodyNextSet(when, observer, target)

      expect(when).toStrictEqual(new Date('2021-05-14T00:01:34.546Z'))
    })

    it('should never return a set that is more than a sidereal day away for any minute of the day', () => {
      for (let minute = 0; minute < 1440; minute++) {
        const when = new Date(datetime.getTime() + minute * 60000)

        const set = getBodyNextSet(when, observer, target)

        expect(typeof set).not.toBe('boolean')

        if (typeof set === 'boolean') {
          return
        }

        const wait = set.datetime.getTime() - when.getTime()

        expect(wait).toBeGreaterThanOrEqual(0)
        // The body sets once every sidereal day of ~86,164.0905 seconds, and so the next set is
        // never further away than that, to within a second:
        expect(wait).toBeLessThanOrEqual(86165000)
      }
    })
  })

  it('should never return a set that is more than a sidereal day away for any body or observer', () => {
    for (const latitude of [-45, 0, 19.820611, 52]) {
      for (const longitude of [-155.468094, 0, 120]) {
        for (let ra = 0; ra < 360; ra += 5) {
          for (let hour = 0; hour < 24; hour++) {
            const when = new Date(datetime.getTime() + hour * 3600000)

            const set = getBodyNextSet(when, { latitude, longitude }, { ra, dec: 7.407064 })

            expect(typeof set).not.toBe('boolean')

            if (typeof set === 'boolean') {
              return
            }

            const wait = set.datetime.getTime() - when.getTime()

            expect(wait).toBeGreaterThanOrEqual(0)
            expect(wait).toBeLessThanOrEqual(86165000)
          }
        }
      }
    }
  })
})

/*****************************************************************************************************************/

describe('isBodyVisibleForNight', () => {
  it('should be defined', () => {
    expect(isBodyVisibleForNight).toBeDefined()
  })

  it('should return true for Polaris on January 1st 2021 at midnight', () => {
    expect(
      isBodyVisibleForNight(
        new Date('2021-01-01T12:00:00.000+00:00'),
        {
          latitude,
          longitude
        },
        polaris
      )
    ).toBe(true)
  })

  it('should return true for Betelgeuse on January 1st 2021 at midnight', () => {
    expect(
      isBodyVisibleForNight(
        new Date('2021-01-01T12:00:00.000+00:00'),
        {
          latitude: 56.130366,
          longitude
        },
        betelgeuse
      )
    ).toBe(true)
  })

  it('should return false for Betelgeuse on July 1st 2021 at midnight', () => {
    expect(
      isBodyVisibleForNight(
        new Date('2021-06-01T12:00:00.000+00:00'),
        {
          latitude: 56.130366,
          longitude
        },
        betelgeuse
      )
    ).toBe(false)
  })

  it('should return false for Canopus on September 1st 2021 at midnight', () => {
    expect(
      isBodyVisibleForNight(
        new Date('2021-09-01T12:00:00.000+00:00'),
        {
          latitude: 56.130366,
          longitude
        },
        {
          ra: 95.9879167,
          dec: -52.6956944
        }
      )
    ).toBe(false)
  })

  it('should not modify the datetime given by the caller', () => {
    const when = new Date('2021-01-01T12:34:56.000+00:00')

    isBodyVisibleForNight(
      when,
      {
        latitude,
        longitude
      },
      polaris
    )

    expect(when.toISOString()).toBe('2021-01-01T12:34:56.000Z')
  })

  it('should return the same visibility irrespective of the host timezone', () => {
    // Betelgeuse is not visible for the night of the 31st May 2021 from Mauna Kea, but is
    // visible for the night before, e.g., the day boundary must be derived in UTC:
    const when = new Date('2021-05-31T03:00:00.000+00:00')

    const TZ = process.env.TZ

    try {
      for (const timezone of ['Pacific/Auckland', 'America/New_York']) {
        process.env.TZ = timezone

        expect(
          isBodyVisibleForNight(
            when,
            {
              latitude,
              longitude
            },
            betelgeuse
          )
        ).toBe(false)
      }
    } finally {
      process.env.TZ = TZ
    }
  })

  it('should return true for an object that rises during the polar night', () => {
    // At 80°N in mid-December the Sun stays below -12° all day, and so the whole day is night, in
    // which an object that rises is above the horizon at some point:
    const visible = isBodyVisibleForNight(
      new Date('2025-12-15T12:00:00Z'),
      { latitude: 80, longitude: 15 },
      { ra: 0, dec: 5 }
    )

    expect(visible).toBe(true)
  })

  it('should return false for a circumpolar object where there is no night', () => {
    // In Edinburgh at midsummer the Sun stays above -12° all night, and so there is no night in
    // which even a circumpolar object, e.g., Polaris, could be observed:
    const visible = isBodyVisibleForNight(
      new Date('2025-06-21T12:00:00Z'),
      { latitude: 55.9533, longitude: -3.1883 },
      { ra: 37.95, dec: 89.26 }
    )

    expect(visible).toBe(false)
  })

  it.each([
    ['2024-05-31', 55.95, -3.19],
    ['2024-05-19', 58, 0]
  ])('should return false on the first date without a night, %s', (date, latitude, longitude) => {
    // On the first date of the season without a night the night of the date before ends just after
    // midnight UTC, e.g., at ~00:28 UTC in Edinburgh, and so midnight UTC is still night, although
    // the date itself has no night of its own, and the object does not rise until after it ends:
    const visible = isBodyVisibleForNight(
      new Date(`${date}T12:00:00Z`),
      { latitude, longitude },
      { ra: 0, dec: 5 }
    )

    expect(visible).toBe(false)
  })

  it.each([[-180], [180]])(
    'should return true at the border of the polar night at a longitude of %s°',
    longitude => {
      // At 80°N on the antimeridian the Sun sets for the last time on the 2nd of December 2025 at
      // ~00:11 UTC, and does not rise the day after, and so the night is bounded from the sunset that
      // is known, and not from the longitude of the observer, which wraps at the antimeridian:
      const visible = isBodyVisibleForNight(
        new Date('2025-12-01T12:00:00Z'),
        { latitude: 80, longitude },
        { ra: 0, dec: 5 }
      )

      expect(visible).toBe(true)
    }
  )
})

/*****************************************************************************************************************/

describe('getBodyNextRise and getBodyNextSet maximum call stack size error', () => {
  it('should not throw a maximum call stack size exceeded error for Messier 4', () => {
    const datetime = new Date('2024-05-31T22:38:21.424Z')

    const d = new Date(2024, 4, 31, 22, 38, 21, 424)

    expect(datetime).toMatchObject(new Date(d.getTime() - d.getTimezoneOffset() * 60000))

    const observer: GeographicCoordinate = {
      latitude: 43.5314582,
      longitude: 5.4483161
    }

    const target: EquatorialCoordinate = {
      ra: 246.275,
      dec: -26.58349
    }

    const set = getBodyNextSet(datetime, observer, target, 0.8190762287002356)
    expect(set).toBeDefined()

    const rise = getBodyNextRise(datetime, observer, target, 0.8190762287002356)
    expect(rise).toBeDefined()
  })

  it('should not throw a maximum call stack size exceeded error for Messier 57', () => {
    const datetime = new Date('2024-05-31T22:38:21.424Z')

    const d = new Date(2024, 4, 31, 22, 38, 21, 424)

    expect(datetime).toMatchObject(new Date(d.getTime() - d.getTimezoneOffset() * 60000))

    const observer: GeographicCoordinate = {
      latitude: 43.5314582,
      longitude: 5.4483161
    }

    const target: EquatorialCoordinate = {
      ra: 283.395875,
      dec: 33.028583
    }

    const set = getBodyNextSet(datetime, observer, target, 0.8190762287002356)
    expect(set).toBeDefined()

    const rise = getBodyNextRise(datetime, observer, target, 0.8190762287002356)
    expect(rise).toBeDefined()
  })

  it('should not throw a maximum call stack size exceeded error for arbitary target', () => {
    const datetime = new Date('2024-05-31T22:38:21.424Z')

    const d = new Date(2024, 4, 31, 22, 38, 21, 424)

    expect(datetime).toMatchObject(new Date(d.getTime() - d.getTimezoneOffset() * 60000))

    const observer: GeographicCoordinate = {
      latitude: 43.5314582,
      longitude: 5.4483161
    }

    const target: EquatorialCoordinate = {
      ra: 83.63320833333333,
      dec: 22.01447222222222
    }

    const set = getBodyNextSet(datetime, observer, target, 0.8190762287002356)
    expect(set).toBeDefined()

    const rise = getBodyNextRise(datetime, observer, target, 0.8190762287002356)
    expect(rise).toBeDefined()
  })
})

/*****************************************************************************************************************/
