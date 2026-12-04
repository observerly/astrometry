/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/moon
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { describe, expect, it } from 'vitest'

/*****************************************************************************************************************/

import {
  convertDegreesToRadians,
  convertEquatorialToHorizontal,
  getCorrectionToEquatorialForNutation,
  getLunarAge,
  getLunarAngularDiameter,
  getLunarAnnualEquationCorrection,
  getLunarArgumentOfLatitude,
  getLunarBrownLunationNumber,
  getLunarCorrectedEclipticLongitudeOfTheAscendingNode,
  getLunarDistance,
  getLunarEclipticCoordinate,
  getLunarEclipticLatitude,
  getLunarEclipticLongitude,
  getLunarElongation,
  getLunarEquatorialCoordinate,
  getLunarEvectionCorrection,
  getLunarEvectionCorrectionToDistance,
  getLunarHorizontalParallax,
  getLunarIllumination,
  getLunarMeanAnomaly,
  getLunarMeanAnomalyCorrection,
  getLunarMeanEclipticLongitude,
  getLunarMeanEclipticLongitudeOfTheAscendingNode,
  getLunarMeanGeometricLongitude,
  getLunarPhase,
  getLunarPhaseAngle,
  getLunarTrueAnomaly,
  getLunarTrueEclipticLongitude,
  getLunarVariationCorrectionToDistance,
  getMoonrise,
  getMoonset,
  getNextFullMoon,
  getNextNewMoon,
  isBlueMoon,
  isFullMoon,
  isNewMoon,
  LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET,
  SOLAR_STANDARD_ALTITUDE_OF_RISE_AND_SET
} from '../src'

import { ARCSECOND_IN_DEGREES, EARTH_RADIUS } from '../src/constants'

/*****************************************************************************************************************/

// For testing we need to specify a date because most calculations are
// differential w.r.t a time component. We set it to the author's birthday:
const datetime = new Date('2021-05-14T00:00:00.000+00:00')

/*****************************************************************************************************************/

describe('getLunarAnnualEquationCorrection', () => {
  it('should be defined', () => {
    expect(getLunarAnnualEquationCorrection).toBeDefined()
  })

  it('should return the correct Lunar annual equation correction for the given date', () => {
    const Ae = getLunarAnnualEquationCorrection(datetime)
    expect(Ae).toBe(0.14508161143747456)
  })
})

/*****************************************************************************************************************/

describe('getLunarMeanAnomaly', () => {
  it('should be defined', () => {
    expect(getLunarMeanAnomaly).toBeDefined()
  })

  it('should return the correct Lunar mean anomaly for the given date', () => {
    const M = getLunarMeanAnomaly(datetime)
    expect(M).toBe(207.64679753119708)
  })

  it('should return the Lunar mean anomaly of Meeus Example 47.a for 1992 April 12.0 TD', () => {
    // 1992 April 12.0 TD is 1992 April 11 23:59:01.816 UTC, e.g., TT − UTC = 26 s + 32.184 s:
    const M = getLunarMeanAnomaly(new Date('1992-04-11T23:59:01.816Z'))
    expect(M).toBeCloseTo(5.150833, 4)
  })
})

/*****************************************************************************************************************/

describe('getLunarMeanGeometricLongitude', () => {
  it('should be defined', () => {
    expect(getLunarMeanGeometricLongitude).toBeDefined()
  })

  it('should return the correct Lunar mean geometric longitude for the given date', () => {
    const l = getLunarMeanGeometricLongitude(datetime)
    expect(l).toBe(80.33681596415408)
  })

  it('should return the Lunar mean geometric longitude of Meeus Example 47.a for 1992 April 12.0 TD', () => {
    // 1992 April 12.0 TD is 1992 April 11 23:59:01.816 UTC, e.g., TT − UTC = 26 s + 32.184 s:
    const l = getLunarMeanGeometricLongitude(new Date('1992-04-11T23:59:01.816Z'))
    expect(l).toBeCloseTo(134.290182, 5)
  })
})

/*****************************************************************************************************************/

describe('getLunarArgumentOfLatitude', () => {
  it('should be defined', () => {
    expect(getLunarArgumentOfLatitude).toBeDefined()
  })

  it('should return the correct Lunar argument of latitude for the given date', () => {
    const F = getLunarArgumentOfLatitude(datetime)
    expect(F).toBe(337.72347616631305)
  })

  it('should return the correct Lunar argument of latitude for the given date in 1977 from Meeus', () => {
    const datetime = new Date('1977-02-13T00:00:00Z')
    const F = getLunarArgumentOfLatitude(datetime)
    expect(F).toBe(120.95841191863292)
  })

  it('should return the correct Lunar argument of latitude for the given date in 2009 from Meeus', () => {
    const datetime = new Date('2009-07-22T02:37:00Z')
    const F = getLunarArgumentOfLatitude(datetime)
    expect(F).toBe(179.8301204055897)
  })

  it('should resolve the lunation k at the Terrestrial Time of the given date', () => {
    // k = T · 1236.85 reaches 264.5 at 2021 May 21 08:38:45.585 TT, e.g., 30 seconds after this date in UTC but
    // ~39 seconds before it in Terrestrial Time, and so k rounds to 265 rather than 264:
    const datetime = new Date('2021-05-21T08:38:15Z')
    const F = getLunarArgumentOfLatitude(datetime)
    expect(F).toBeCloseTo(8.393978867403348, 6)
  })
})

/*****************************************************************************************************************/

describe('getLunarMeanEclipticLongitude', () => {
  it('should be defined', () => {
    expect(getLunarMeanEclipticLongitude).toBeDefined()
  })

  it('should return the correct Lunar mean ecliptic longitude for the given date', () => {
    const λ = getLunarMeanEclipticLongitude(datetime)
    expect(λ).toBe(80.33687430074497)
  })

  it('should resolve the Lunar mean ecliptic longitude at the Terrestrial Time of the given date', () => {
    // 2021 May 14 0h UTC is JD 2459348.500800741 TT, e.g., TT − UTC = 37 s + 32.184 s, and so the number of days
    // since J2000.0 is 7803.500800741, e.g., λ = 13.1763964746 · 7803.500800741 + 218.31643388 (mod 360):
    const λ = getLunarMeanEclipticLongitude(datetime)
    expect(λ).toBeCloseTo(80.33687430074497, 9)
  })

  it.each([
    '1900-01-01T00:00:00Z',
    '1950-01-01T00:00:00Z',
    '2050-01-01T00:00:00Z',
    '2099-12-31T00:00:00Z'
  ])('should not drift from the Lunar mean longitude of Meeus for %s', iso => {
    // The mean longitude advances by 481267.88123421° per Julian century (Meeus, Equation 47.1), and so it
    // agrees with the mean geometric longitude of Meeus to within a few arcseconds over the centuries:
    const λ = getLunarMeanEclipticLongitude(new Date(iso))

    const L = getLunarMeanGeometricLongitude(new Date(iso))

    expect(Math.abs(((λ - L + 540) % 360) - 180)).toBeLessThan(0.002)
  })
})

/*****************************************************************************************************************/

describe('getLunarEvectionCorrection', () => {
  it('should be defined', () => {
    expect(getLunarEvectionCorrection).toBeDefined()
  })

  it('should return the correct Lunar evection correction for the given date', () => {
    const Ev = getLunarEvectionCorrection(datetime)
    expect(Ev).toBe(-0.5613244733858357)
  })
})

/*****************************************************************************************************************/

describe('getLunarEvectionCorrectionToDistance', () => {
  it('should be defined', () => {
    expect(getLunarEvectionCorrectionToDistance).toBeDefined()
  })

  it('should return the correct Lunar evection correction to the distance for the given date', () => {
    const Ev = getLunarEvectionCorrectionToDistance(datetime)
    expect(Ev).toBe(3320642.126103393)
  })

  it('should share the argument of the Lunar evection correction to the longitude', () => {
    // The evection displaces the Moon by 1.2739° · sin(A) in longitude and by −3,699,111 m · cos(A) in distance,
    // for the one argument A = 2(λ − l) − M, and so the two lie on the unit circle once scaled by their amplitudes:
    for (let day = 0; day < 60; day += 3) {
      const datetime = new Date(Date.UTC(2026, 0, 1) + day * 86400000)

      const longitude = getLunarEvectionCorrection(datetime) / 1.2739

      const distance = getLunarEvectionCorrectionToDistance(datetime) / -3699111

      expect(longitude ** 2 + distance ** 2).toBeCloseTo(1, 12)
    }
  })

  it('should never exceed the amplitude of the evection in distance', () => {
    for (let day = 0; day < 365; day += 1) {
      const datetime = new Date(Date.UTC(2026, 0, 1) + day * 86400000)

      expect(Math.abs(getLunarEvectionCorrectionToDistance(datetime))).toBeLessThanOrEqual(3699111)
    }
  })
})

/*****************************************************************************************************************/

describe('getLunarVariationCorrectionToDistance', () => {
  it('should be defined', () => {
    expect(getLunarVariationCorrectionToDistance).toBeDefined()
  })

  it('should return the correct Lunar variation correction to the distance for the given date', () => {
    const V = getLunarVariationCorrectionToDistance(datetime)
    expect(V).toBe(-1746178.6925718188)
  })

  it('should bring the Moon nearer at the new and full Moon and further at the quarters', () => {
    // The full Moon is on the 26th of May 2021 at ~11:14 UTC (ERFA moon98 and epv00):
    expect(getLunarVariationCorrectionToDistance(new Date('2021-05-26T11:14:00Z'))).toBeLessThan(
      -2900000
    )

    // The last quarter is on the 2nd of June 2021 at ~07:24 UTC (ERFA moon98 and epv00):
    expect(getLunarVariationCorrectionToDistance(new Date('2021-06-02T07:24:00Z'))).toBeGreaterThan(
      2800000
    )

    // The new Moon is on the 10th of June 2021 at ~10:53 UTC (ERFA moon98 and epv00):
    expect(getLunarVariationCorrectionToDistance(new Date('2021-06-10T10:53:00Z'))).toBeLessThan(
      -2900000
    )
  })

  it('should never exceed the amplitude of the variation in distance', () => {
    for (let day = 0; day < 365; day += 1) {
      const datetime = new Date(Date.UTC(2026, 0, 1) + day * 86400000)

      expect(Math.abs(getLunarVariationCorrectionToDistance(datetime))).toBeLessThanOrEqual(2955968)
    }
  })
})

/*****************************************************************************************************************/

describe('getLunarMeanEclipticLongitudeOfTheAscendingNode', () => {
  it('should be defined', () => {
    expect(getLunarMeanEclipticLongitudeOfTheAscendingNode).toBeDefined()
  })

  it('should return the correct Lunar mean ecliptic longitude of the ascending node for the given date', () => {
    const Ω = getLunarMeanEclipticLongitudeOfTheAscendingNode(datetime)
    expect(Ω).toBe(71.81872094764617)
  })

  it('should resolve the Lunar mean ecliptic longitude of the ascending node at the Terrestrial Time of the given date', () => {
    // 2021 May 14 0h UTC is JD 2459348.500800741 TT, e.g., TT − UTC = 37 s + 32.184 s, and so the number of days
    // since J2000.0 is 7803.500800741, e.g., Ω = 125.044522 − 0.0529539 · 7803.500800741 (mod 360):
    const Ω = getLunarMeanEclipticLongitudeOfTheAscendingNode(datetime)
    expect(Ω).toBeCloseTo(71.81872094764617, 9)
  })

  it('should return the mean (uncorrected) ascending node for the Meeus example epoch', () => {
    // Meeus, Astronomical Algorithms, Example 22.a (1987 April 10.0 TD), Ω = 11.2531 degrees:
    const Ω = getLunarMeanEclipticLongitudeOfTheAscendingNode(
      new Date('1987-04-10T00:00:00.000+00:00')
    )
    expect(Ω).toBeCloseTo(11.2531, 1)
  })
})

/*****************************************************************************************************************/

describe('getLunarMeanAnomalyCorrection', () => {
  it('should be defined', () => {
    expect(getLunarMeanAnomalyCorrection).toBeDefined()
  })

  it('should return the correct Lunar mean anomaly correction for the given date', () => {
    const Ac = getLunarMeanAnomalyCorrection(datetime)
    expect(Ac).toBe(206.65147758075557)
  })
})

/*****************************************************************************************************************/

describe('getLunarTrueAnomaly', () => {
  it('should be defined', () => {
    expect(getLunarTrueAnomaly).toBeDefined()
  })

  it('should return the correct Lunar true anomaly for the given date', () => {
    // The corrected mean anomaly of 206.65147758075557° displaced by the equation of the centre of ~−2.6492°:
    const ν = getLunarTrueAnomaly(datetime)
    expect(ν).toBe(204.00223551877838)
  })
})

/*****************************************************************************************************************/

describe('getLunarTrueEclipticLongitude', () => {
  it('should be defined', () => {
    expect(getLunarTrueEclipticLongitude).toBeDefined()
  })

  it('should return the correct Lunar true ecliptic longitude for the given date', () => {
    const λ = getLunarTrueEclipticLongitude(datetime)
    expect(λ).toBe(77.46330177018255)
  })
})

/*****************************************************************************************************************/

describe('getLunarCorrectedEclipticLongitudeOfTheAscendingNode', () => {
  it('should be defined', () => {
    expect(getLunarCorrectedEclipticLongitudeOfTheAscendingNode).toBeDefined()
  })

  it('should return the correct Lunar corrected ecliptic longitude of the ascending node for the given date', () => {
    const Ω = getLunarCorrectedEclipticLongitudeOfTheAscendingNode(datetime)
    expect(Ω).toBe(71.69378522197343)
  })
})

/*****************************************************************************************************************/

describe('getLunarEclipticLongitude', () => {
  it('should be defined', () => {
    expect(getLunarEclipticLongitude).toBeDefined()
  })

  it('should return the correct Lunar ecliptic longitude for the given date', () => {
    const λ = getLunarEclipticLongitude(datetime)
    expect(λ).toBe(77.36648908174726)
  })

  it.each([
    {
      name: 'the 1st of March 1950',
      datetime: '1950-03-01T00:00:00.000Z',
      longitude: 115.26244450503094
    },
    {
      name: 'the new Moon of November 1987',
      datetime: '1987-11-21T06:33:31.000Z',
      longitude: 238.40893776283843
    },
    {
      name: 'the new Moon of January 1999',
      datetime: '1999-01-17T15:46:46.000Z',
      longitude: 297.0870265839949
    },
    {
      name: 'J2000.0',
      datetime: '2000-01-01T12:00:00.000Z',
      longitude: 223.32784782932848
    },
    {
      name: 'the new Moon of August 2004',
      datetime: '2004-08-16T01:24:32.000Z',
      longitude: 143.53066272298213
    },
    {
      name: 'the 4th of July 2010',
      datetime: '2010-07-04T18:00:00.000Z',
      longitude: 14.249959309451711
    },
    {
      name: 'the total solar eclipse of August 2017',
      datetime: '2017-08-21T18:30:44.000Z',
      longitude: 148.89067392810108
    },
    {
      name: 'the 14th of May 2021',
      datetime: '2021-05-14T00:00:00.000Z',
      longitude: 77.36669981966324
    },
    {
      name: 'the full Moon of May 2021',
      datetime: '2021-05-26T11:14:30.000Z',
      longitude: 245.4400642510544
    },
    {
      name: 'the new Moon of September 2024',
      datetime: '2024-09-03T01:55:00.000Z',
      longitude: 161.06658113778764
    },
    {
      name: 'the new Moon of January 2025',
      datetime: '2025-01-29T12:36:36.000Z',
      longitude: 309.86257347816746
    },
    {
      name: 'the 15th of November 2026',
      datetime: '2026-11-15T05:00:00.000Z',
      longitude: 297.8290761600208
    },
    {
      name: 'the full Moon of December 2026',
      datetime: '2026-12-24T01:28:57.000Z',
      longitude: 92.23614150513987
    },
    {
      name: 'the 1st of January 2030',
      datetime: '2030-01-01T00:00:00.000Z',
      longitude: 238.41676021931784
    },
    {
      name: 'the new Moon of March 2036',
      datetime: '2036-03-27T20:57:31.000Z',
      longitude: 7.774165508255904
    },
    {
      name: 'the full Moon of September 2043',
      datetime: '2043-09-19T01:47:45.000Z',
      longitude: 356.0447153910693
    },
    {
      name: 'the 15th of June 2050',
      datetime: '2050-06-15T09:00:00.000Z',
      longitude: 35.69731243994609
    },
    {
      name: 'the 10th of October 2075',
      datetime: '2075-10-10T22:00:00.000Z',
      longitude: 209.4895704762967
    },
    {
      name: 'the 1st of January 2100',
      datetime: '2100-01-01T00:00:00.000Z',
      longitude: 157.41147707218082
    }
  ])('should agree with the ecliptic longitude of ERFA moon98 for ', ({ datetime, longitude }) => {
    // The geometric ecliptic longitude of the Moon of ERFA moon98, referred to the mean ecliptic
    // and equinox of the date by ERFA ecm06:
    const λ = getLunarEclipticLongitude(new Date(datetime))

    expect(Math.abs(((((λ - longitude) % 360) + 540) % 360) - 180)).toBeLessThan(
      ARCSECOND_IN_DEGREES
    )
  })
})

/*****************************************************************************************************************/

describe('getLunarEclipticLatitude', () => {
  it('should be defined', () => {
    expect(getLunarEclipticLatitude).toBeDefined()
  })

  it('should return the correct Lunar ecliptic latitude for the given date', () => {
    const β = getLunarEclipticLatitude(datetime)
    expect(β).toBe(0.5165631350205399)
  })
})

/*****************************************************************************************************************/

describe('getLunarEclipticCoordinate', () => {
  it('should be defined', () => {
    expect(getLunarEclipticCoordinate).toBeDefined()
  })

  it('should return the correct Lunar ecliptic coordinate for the given date', () => {
    const { λ, β } = getLunarEclipticCoordinate(datetime)
    expect(λ).toBe(77.44020837285663)
    expect(β).toBe(0.5165631350205399)
  })
})

/*****************************************************************************************************************/

describe('getLunarEquatorialCoordinate', () => {
  it('should be defined', () => {
    expect(getLunarEquatorialCoordinate).toBeDefined()
  })

  it('should return the correct Lunar equatorial coordinate for the given date', () => {
    const datetime = new Date('2015-01-02T03:00:00.000+00:00')
    const { ra, dec } = getLunarEquatorialCoordinate(datetime)
    expect(ra).toBe(64.18621356617048)
    expect(dec).toBe(17.28348391119229)
  })

  it('should return a right ascension in the range [0, 360) for the given date', () => {
    // On the 7th of September 2025 the Moon lies just west of 0h, e.g., at a right ascension of
    // ~346.5°, and not at the -13.5° the arc tangent gives:
    const { ra } = getLunarEquatorialCoordinate(new Date('2025-09-07T18:00:00Z'))

    expect(ra).toBeCloseTo(346.53492823627744, 10)
  })
})

/*****************************************************************************************************************/

describe('getLunarElongation', () => {
  it('should be defined', () => {
    expect(getLunarElongation).toBeDefined()
  })

  it('should return the correct Lunar elongation for the given date', () => {
    const datetime = new Date('2015-01-02T03:00:00.000+00:00')
    const E = getLunarElongation(datetime)
    expect(E).toBe(143.7935539263054)
  })
})

/*****************************************************************************************************************/

describe('getLunarAngularDiameter', () => {
  it('should be defined', () => {
    expect(getLunarAngularDiameter).toBeDefined()
  })

  it('should return the correct Lunar angular diameter for the given date', () => {
    // The geocentric angular diameter is ~0.5141° (ERFA moon98), e.g., at a distance of ~387,394 km:
    const datetime = new Date('2015-01-02T03:00:00.000+00:00')
    const δ = getLunarAngularDiameter(datetime)
    expect(δ).toBe(0.5141592786997399)
  })

  it('should return a smaller Lunar angular diameter at apogee than at perigee', () => {
    // The Moon is at perigee on the 1st of January 2026 at ~22:00 UTC, at a distance of ~360,363 km and with
    // an angular diameter of ~0.5526° (ERFA moon98):
    const perigee = getLunarAngularDiameter(new Date('2026-01-01T22:00:00Z'))

    // The Moon is at apogee on the 13th of January 2026 at ~21:00 UTC, at a distance of ~405,403 km and with
    // an angular diameter of ~0.4912° (ERFA moon98):
    const apogee = getLunarAngularDiameter(new Date('2026-01-13T21:00:00Z'))

    expect(perigee).toBeCloseTo(0.5525006104225229, 10)
    expect(apogee).toBeCloseTo(0.49115537475983245, 10)
  })

  it('should return the correct Lunar angular diameter for the given date in 1977 from Meeus', () => {
    const palomer = {
      latitude: 33.3561111,
      longitude: -117.1611,
      elevation: 1706
    }

    // The topocentric angular diameter is ~0.5306° (ERFA moon98), e.g., at a topocentric distance of ~375,327 km:
    const datetime = new Date('1977-02-13T00:00:00Z')
    const δ = getLunarAngularDiameter(datetime, palomer)
    expect(δ).toBeCloseTo(0.5309009294051787, 10)
  })
})

/*****************************************************************************************************************/

describe('getLunarDistance', () => {
  it('should be defined', () => {
    expect(getLunarDistance).toBeDefined()
  })

  it('should return the correct Lunar distance for the given date', () => {
    // The geocentric distance is ~387,394 km (ERFA moon98):
    const datetime = new Date('2015-01-02T03:00:00.000+00:00')
    const Δ = getLunarDistance(datetime)
    expect(Δ).toBe(387346194.55599594)
  })

  it('should return the correct Lunar distance at perigee and apogee', () => {
    // The Moon is at perigee on the 1st of January 2026 at ~22:00 UTC, at a distance of ~360,363 km (ERFA moon98):
    const perigee = getLunarDistance(new Date('2026-01-01T22:00:00Z'))

    // The Moon is at apogee on the 13th of January 2026 at ~21:00 UTC, at a distance of ~405,403 km (ERFA moon98):
    const apogee = getLunarDistance(new Date('2026-01-13T21:00:00Z'))

    expect(perigee).toBeCloseTo(360465918.48594505, 4)
    expect(apogee).toBeCloseTo(405488059.8576063, 4)

    // The distance at apogee exceeds the semi-major axis of the Moon's orbit, e.g., ~384,400 km:
    expect(apogee).toBeGreaterThan(3.844e8)
    expect(perigee).toBeLessThan(3.844e8)

    // The evection and the variation, of up to ~3,699 km and ~2,956 km, are resolved, and so the distance is
    // within ~1,000 km of the reference at both perigee and apogee:
    expect(Math.abs(perigee - 360363100)).toBeLessThan(1000000)
    expect(Math.abs(apogee - 405403000)).toBeLessThan(1000000)
  })
})

/*****************************************************************************************************************/

describe('getLunarHorizontalParallax', () => {
  it('should be defined', () => {
    expect(getLunarHorizontalParallax).toBeDefined()
  })

  it('should return the correct Lunar horizontal parallax for the given date', () => {
    const π = getLunarHorizontalParallax(datetime)
    expect(π).toBe(0.9022447848981917)
  })

  it.each([
    {
      name: 'Meeus Example 47.a for 1992 April 12.0 TD',
      datetime: '1992-04-11T23:59:01.816Z',
      parallax: 0.99199
    },
    {
      name: 'the perigee of the 1st of January 2026 of ERFA moon98',
      datetime: '2026-01-01T22:00:00Z',
      parallax: 1.014142
    },
    {
      name: 'the apogee of the 13th of January 2026 of ERFA moon98',
      datetime: '2026-01-13T21:00:00Z',
      parallax: 0.901462
    }
  ])(
    'should agree with the horizontal parallax of $name to within two arcseconds',
    ({ datetime, parallax }) => {
      // The reference parallax is resolved from the geocentric distance of the reference, e.g., 368,409.7 km
      // for Meeus Example 47.a, and ~360,363 km and ~405,403 km at the perigee and apogee of ERFA moon98:
      const π = getLunarHorizontalParallax(new Date(datetime))
      expect(Math.abs(π - parallax)).toBeLessThan(2 * ARCSECOND_IN_DEGREES)
    }
  )

  it('should subtend the equatorial radius of the Earth at the distance of the Moon', () => {
    const π = getLunarHorizontalParallax(datetime)
    expect(Math.sin(convertDegreesToRadians(π)) * getLunarDistance(datetime)).toBeCloseTo(
      EARTH_RADIUS,
      6
    )
  })

  it('should be greater at perigee than at apogee', () => {
    // The Moon is at perigee on the 1st of January 2026 at ~22:00 UTC (ERFA moon98):
    const perigee = getLunarHorizontalParallax(new Date('2026-01-01T22:00:00Z'))

    // The Moon is at apogee on the 13th of January 2026 at ~21:00 UTC (ERFA moon98):
    const apogee = getLunarHorizontalParallax(new Date('2026-01-13T21:00:00Z'))

    expect(perigee).toBeGreaterThan(apogee)

    // The horizontal parallax lies between ~53.9' at the farthest apogee and ~61.5' at the nearest perigee:
    expect(apogee).toBeGreaterThan(53.9 / 60)
    expect(perigee).toBeLessThan(61.5 / 60)
  })

  it('should not modify the given datetime', () => {
    const when = new Date('2021-05-14T00:00:00.000+00:00')
    getLunarHorizontalParallax(when)
    expect(when).toEqual(new Date('2021-05-14T00:00:00.000+00:00'))
  })
})

/*****************************************************************************************************************/

describe('getLunarAge', () => {
  it('should be defined', () => {
    expect(getLunarAge).toBeDefined()
  })

  it('should return the correct Lunar age for the given date', () => {
    const datetime = new Date('2015-01-01T00:00:00.000+00:00')
    const { A, age } = getLunarAge(datetime)
    expect(A).toBe(130.46354013829688)
    expect(age).toBe(10.701851717799972)
  })
})

/*****************************************************************************************************************/

describe('getLunarPhaseAngle', () => {
  it('should be defined', () => {
    expect(getLunarPhaseAngle).toBeDefined()
  })

  it('should return the correct Lunar phase angle for the given date', () => {
    const datetime = new Date('2015-01-01T00:00:00.000+00:00')
    const PA = getLunarPhaseAngle(datetime)
    expect(PA).toBe(49.60510633039294)
  })
})

/*****************************************************************************************************************/

describe('getLunarIllumination', () => {
  it('should be defined', () => {
    expect(getLunarIllumination).toBeDefined()
  })

  it('should return the correct Lunar illumination for the given date', () => {
    const datetime = new Date('2015-01-01T00:00:00.000+00:00')
    const K = getLunarIllumination(datetime)
    expect(K).toBe(82.40260142302462)
  })
})

/*****************************************************************************************************************/

describe('getLunarPhase', () => {
  it('should be defined', () => {
    expect(getLunarPhase).toBeDefined()
  })

  it('should return the correct Lunar phase for the given date as Waxing Gibbous', () => {
    const datetime = new Date('2015-01-02T02:00:00.000+00:00')
    const phase = getLunarPhase(datetime)
    expect(phase).toBe('Waxing Gibbous')
  })

  it('should return the correct Lunar phase for the given date as Full Moon', () => {
    const datetime = new Date('2015-01-05T07:00:00.000+00:00')
    const phase = getLunarPhase(datetime)
    expect(phase).toBe('Full')
  })

  it('should return the correct Lunar phase for the given date as Waning Gibbous', () => {
    const datetime = new Date('2015-01-07T23:00:00.000+00:00')
    const phase = getLunarPhase(datetime)
    expect(phase).toBe('Waning Gibbous')
  })

  it('should return the correct Lunar phase for the given date as Last Quarter', () => {
    const datetime = new Date('2015-02-12T17:00:00.000+00:00')
    const phase = getLunarPhase(datetime)
    expect(phase).toBe('Last Quarter')
  })

  it('should return New at the exact New Moon instant', () => {
    // New Moon of 2021-01-13 occurred at ~05:00 UTC. Previously this instant
    // (and the hours after it) was misclassified as Waxing Crescent:
    const datetime = new Date('2021-01-13T05:00:00.000+00:00')
    expect(getLunarPhase(datetime)).toBe('New')
  })

  it('should return New symmetrically on both sides of the New Moon instant', () => {
    // Hours before and after the New Moon should both read as New; previously
    // only the time before the instant did, the time after read as Crescent:
    expect(getLunarPhase(new Date('2021-01-12T20:00:00.000+00:00'))).toBe('New')
    expect(getLunarPhase(new Date('2021-01-13T13:00:00.000+00:00'))).toBe('New')
  })

  it('should return Full symmetrically on both sides of the Full Moon instant', () => {
    // Full Moon of 2021-01-28 occurred at ~19:16 UTC; the window either side
    // should read as Full, not skewed to one side as Waxing/Waning Gibbous:
    expect(getLunarPhase(new Date('2021-01-28T13:00:00.000+00:00'))).toBe('Full')
    expect(getLunarPhase(new Date('2021-01-29T01:00:00.000+00:00'))).toBe('Full')
  })
})

/*****************************************************************************************************************/

describe('getLunarBrownLunationNumber', () => {
  it('should return the correct Brown Lunation number for the given datetime', () => {
    const LBN = getLunarBrownLunationNumber(datetime)
    expect(LBN).toBe(1217)
  })

  it.each([
    ['1923-01-17T03:00:00Z', 1],
    ['1923-02-10T00:00:00Z', 1],
    ['1923-02-16T00:00:00Z', 2],
    ['2000-01-06T19:00:00Z', 953],
    ['2000-01-25T00:00:00Z', 953],
    ['2021-06-01T00:00:00Z', 1217],
    ['2021-06-10T12:00:00Z', 1218]
  ])(
    'should return the Brown Lunation number of the lunation in progress at %s',
    (iso, expected) => {
      // The lunation begins at its New Moon, e.g., Lunation 1 on the 17th of January 1923, Lunation 953
      // on the 6th of January 2000 and Lunation 1218 on the 10th of June 2021 at ~10:53 UTC, and it
      // does not advance until the next New Moon, e.g., not at the Full Moon half a lunation before it:
      expect(getLunarBrownLunationNumber(new Date(iso))).toBe(expected)
    }
  )
})

/*****************************************************************************************************************/

describe.each([
  ...Array.from({ length: 31 }, (_, i) => i + 1).map(day => ({
    date: new Date(2021, 0, day, 0, 0, 0, 0)
  }))
])('isNewMoon', ({ date }) => {
  it('should return only when the Moon is a New Moon', () => {
    if ([13].includes(date.getDate()) && date.getMonth() === 0 && date.getFullYear() === 2021) {
      expect(isNewMoon(date)).toBe(true)
    } else {
      expect(isNewMoon(date)).toBe(false)
    }
  })

  it('should never return an invalid phase', () => {
    expect(getLunarPhase(date) === 'Invalid').toBe(false)
  })
})

/*****************************************************************************************************************/

describe.each([
  ...Array.from({ length: 31 }, (_, i) => i + 1).map(day => ({
    date: new Date(2021, 0, day, 0, 0, 0, 0)
  }))
])('isFullMoon', ({ date }) => {
  it('should return only when the Moon is a Full Moon', () => {
    if ([29].includes(date.getDate()) && date.getMonth() === 0 && date.getFullYear() === 2021) {
      expect(isFullMoon(date)).toBe(true)
    } else {
      expect(isFullMoon(date)).toBe(false)
    }
  })

  it('should never return an invalid phase', () => {
    expect(getLunarPhase(date) === 'Invalid').toBe(false)
  })
})

/*****************************************************************************************************************/

describe('getNextNewMoon', () => {
  it('should be defined', () => {
    expect(getNextNewMoon).toBeDefined()
  })

  it('should return the correct date of the next New Moon', () => {
    // The new Moon is on the 10th of June 2021 at ~10:53 UTC (ERFA moon98 and epv00):
    const nextNewMoon = getNextNewMoon(datetime)
    expect(nextNewMoon.toISOString()).toBe('2021-06-10T10:53:43.126Z')
  })

  it('should return a new Moon that is still to come for a datetime just after one', () => {
    // The Moon reads as new for ~22 hours about the syzygy, and so a datetime within that window
    // but beyond the syzygy resolved the new Moon that had already passed:
    const passed = new Date('2024-09-03T01:56:16.657Z')

    for (const hours of [1, 6, 12, 18]) {
      const datetime = new Date(passed.getTime() + hours * 60 * 60 * 1000)

      expect(getNextNewMoon(datetime).getTime()).toBeGreaterThan(datetime.getTime())
    }
  })

  it('should return the imminent new Moon for a datetime just before one', () => {
    // The new Moon is on the 3rd of September 2024 at ~01:55 UTC (ERFA moon98 and epv00):
    const datetime = new Date('2024-09-02T23:00:00.000Z')

    expect(getNextNewMoon(datetime).toISOString()).toBe('2024-09-03T01:56:36.535Z')
  })

  it.each([
    {
      name: 'the new Moon of November 1987',
      conjunction: '1987-11-21T06:33:31.746Z'
    },
    {
      name: 'the new Moon of January 1999',
      conjunction: '1999-01-17T15:46:46.822Z'
    },
    {
      name: 'the new Moon of August 2004',
      conjunction: '2004-08-16T01:24:32.589Z'
    },
    {
      name: 'the new Moon of August 2017',
      conjunction: '2017-08-21T18:30:44.479Z'
    },
    {
      name: 'the new Moon of May 2021',
      conjunction: '2021-05-11T19:00:26.284Z'
    },
    {
      name: 'the new Moon of January 2025',
      conjunction: '2025-01-29T12:36:36.314Z'
    },
    {
      name: 'the new Moon of December 2026',
      conjunction: '2026-12-09T00:52:35.904Z'
    },
    {
      name: 'the new Moon of March 2036',
      conjunction: '2036-03-27T20:57:31.877Z'
    },
    {
      name: 'the new Moon of September 2043',
      conjunction: '2043-09-03T13:17:59.275Z'
    },
    {
      name: 'the new Moon of May 2047',
      conjunction: '2047-05-24T20:28:15.359Z'
    }
  ])(
    'should agree with the conjunction in longitude of ERFA moon98 and epv00 for $name',
    ({ conjunction }) => {
      // The new Moon is the conjunction of the Moon and the Sun in ecliptic longitude, and the
      // search begins two days before it:
      const expected = new Date(conjunction).getTime()

      const newMoon = getNextNewMoon(new Date(expected - 2 * 24 * 60 * 60 * 1000))

      expect(Math.abs(newMoon.getTime() - expected)).toBeLessThan(60 * 1000)
    }
  )
})

/*****************************************************************************************************************/

describe('getNextFullMoon', () => {
  it('should be defined', () => {
    expect(getNextFullMoon).toBeDefined()
  })

  it('should return the correct date of the next Full Moon', () => {
    // The full Moon is on the 26th of May 2021 at ~11:14 UTC (ERFA moon98 and epv00):
    const nextFullMoon = getNextFullMoon(datetime)
    expect(nextFullMoon.toISOString()).toBe('2021-05-26T11:14:43.765Z')
  })

  it('should return a full Moon that is still to come for a datetime just after one', () => {
    // The Moon reads as full for ~20 hours about the syzygy, and so a datetime within that window
    // but beyond the syzygy resolved the full Moon that had already passed:
    const passed = new Date('2024-08-19T18:31:12.790Z')

    for (const hours of [1, 6, 12, 18]) {
      const datetime = new Date(passed.getTime() + hours * 60 * 60 * 1000)

      expect(getNextFullMoon(datetime).getTime()).toBeGreaterThan(datetime.getTime())
    }
  })

  it.each([
    {
      name: 'the full Moon of December 1987',
      opposition: '1987-12-05T08:01:42.387Z'
    },
    {
      name: 'the full Moon of January 1999',
      opposition: '1999-01-31T16:07:23.816Z'
    },
    {
      name: 'the full Moon of August 2004',
      opposition: '2004-08-30T02:22:58.137Z'
    },
    {
      name: 'the full Moon of September 2017',
      opposition: '2017-09-06T07:03:31.698Z'
    },
    {
      name: 'the full Moon of May 2021',
      opposition: '2021-05-26T11:14:30.957Z'
    },
    {
      name: 'the full Moon of February 2025',
      opposition: '2025-02-12T13:54:03.456Z'
    },
    {
      name: 'the full Moon of December 2026',
      opposition: '2026-12-24T01:28:57.750Z'
    },
    {
      name: 'the full Moon of April 2036',
      opposition: '2036-04-10T20:23:17.290Z'
    },
    {
      name: 'the full Moon of September 2043',
      opposition: '2043-09-19T01:47:45.101Z'
    },
    {
      name: 'the full Moon of June 2047',
      opposition: '2047-06-08T02:05:32.445Z'
    }
  ])(
    'should agree with the opposition in longitude of ERFA moon98 and epv00 for $name',
    ({ opposition }) => {
      // The full Moon is the opposition of the Moon and the Sun in ecliptic longitude, and the
      // search begins two days before it:
      const expected = new Date(opposition).getTime()

      const fullMoon = getNextFullMoon(new Date(expected - 2 * 24 * 60 * 60 * 1000))

      expect(Math.abs(fullMoon.getTime() - expected)).toBeLessThan(60 * 1000)
    }
  )

  it.each([
    {
      name: 'midnight',
      datetime: '2026-12-07T00:00:00.000Z'
    },
    {
      name: 'six minutes past midnight',
      datetime: '2026-12-07T00:06:00.000Z'
    },
    {
      name: 'a quarter to seven',
      datetime: '2026-12-07T06:45:00.000Z'
    }
  ])(
    'should not depend on the minute the search begins at for a search from $name',
    ({ datetime }) => {
      // The full Moon of December 2026 is on the 24th at ~01:29 UTC (ERFA moon98 and epv00), and it
      // is the same instant whatever minute the search begins at:
      const fullMoon = getNextFullMoon(new Date(datetime))

      expect(
        Math.abs(fullMoon.getTime() - new Date('2026-12-24T01:28:57.750Z').getTime())
      ).toBeLessThan(60 * 1000)

      expect(
        Math.abs(
          fullMoon.getTime() - getNextFullMoon(new Date('2026-12-07T00:00:00.000Z')).getTime()
        )
      ).toBeLessThan(1000)
    }
  )
})

/*****************************************************************************************************************/

describe('isBlueMoon', () => {
  it('should be defined', () => {
    expect(isBlueMoon).toBeDefined()
  })

  it('should return true for January 31st 1999', () => {
    // We know there is a second full moon in January 1999:
    const datetime = new Date('1999-01-31T16:08:00Z')
    expect(isBlueMoon(datetime)).toBe(true)
  })

  it('should return true for March 31st 1999', () => {
    // We know there is a second full moon in March 1999:
    const datetime = new Date('1999-03-31T23:49:00Z')
    expect(isBlueMoon(datetime)).toBe(true)
  })

  it('should return false for May 29th 2021', () => {
    const datetime = new Date('2021-05-29T12:00:00Z')
    expect(isBlueMoon(datetime)).toBe(false)
  })

  it('should not depend on the timezone of the host system', () => {
    // The calendar month is the month of UTC, and so the same instant is a Blue Moon wherever the
    // host is. The instants below fall on the last day of the month of UTC, but on the first day
    // of the next month for a host to the east of it, and, for the one late in the day, on the
    // penultimate day of the month for a host to the west of it:
    const timezone = process.env.TZ

    try {
      // N.B. July 2004 has full Moons on the 2nd and the 31st, and so the 31st is a Blue Moon:
      for (const iso of ['1999-03-31T23:49:00Z', '2023-08-31T01:35:00Z', '2004-07-31T18:05:00Z']) {
        for (const TZ of ['UTC', 'Pacific/Auckland', 'Asia/Tokyo', 'America/Los_Angeles']) {
          process.env.TZ = TZ

          expect(isBlueMoon(new Date(iso))).toBe(true)
        }
      }
    } finally {
      process.env.TZ = timezone
    }
  })

  it.each([
    ['2004-08-29T18:00:00Z', 'the only full Moon of August 2004, on the 30th'],
    ['2026-06-29T23:56:00Z', 'the only full Moon of June 2026'],
    ['2026-07-29T15:15:00Z', 'the only full Moon of July 2026']
  ])('should return false for %s, %s', iso => {
    // A full Moon late in the month is only a Blue Moon if there was an earlier full Moon in the
    // same calendar month:
    expect(isBlueMoon(new Date(iso))).toBe(false)
  })

  it('should return true for August 31st 2023', () => {
    // We know there is a second full moon in August 2023:
    const datetime = new Date('2023-08-31T01:35:00Z')
    expect(isBlueMoon(datetime)).toBe(true)
  })

  it.each([
    {
      name: 'the last day of June 1977',
      datetime: '1977-06-30T23:24:31.841Z',
      opposition: '1977-07-01T03:24:31.841Z'
    },
    {
      name: 'the last day of January 1980',
      datetime: '1980-01-31T23:21:49.756Z',
      opposition: '1980-02-01T02:21:49.756Z'
    },
    {
      name: 'the last day of November 1982',
      datetime: '1982-11-30T23:21:31.820Z',
      opposition: '1982-12-01T00:21:31.820Z'
    },
    {
      name: 'the last day of August 1993',
      datetime: '1993-08-31T23:33:37.665Z',
      opposition: '1993-09-01T02:33:37.665Z'
    },
    {
      name: 'the last day of June 1996',
      datetime: '1996-06-30T23:58:47.242Z',
      opposition: '1996-07-01T03:58:47.242Z'
    },
    {
      name: 'the last day of October 2001',
      datetime: '2001-10-31T23:41:41.945Z',
      opposition: '2001-11-01T05:41:41.945Z'
    },
    {
      name: 'the last day of May 2007',
      datetime: '2007-05-31T23:04:13.934Z',
      opposition: '2007-06-01T01:04:13.934Z'
    },
    {
      name: 'the last day of April 2045',
      datetime: '2045-04-30T23:52:53.452Z',
      opposition: '2045-05-01T05:52:53.452Z'
    },
    {
      name: 'the last day of December 2047',
      datetime: '2047-12-31T23:57:58.056Z',
      opposition: '2048-01-01T06:57:58.056Z'
    }
  ])(
    'should return false for $name, where the full Moon of ERFA moon98 and epv00 falls in the next month',
    ({ datetime }) => {
      // The Moon reads as full on the last day of the month, but the opposition in longitude of ERFA
      // moon98 and epv00 is on the first day of the next month, and so it is not a Blue Moon:
      expect(isBlueMoon(new Date(datetime))).toBe(false)
    }
  )
})

/*****************************************************************************************************************/

describe('LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET', () => {
  it('should be defined', () => {
    expect(LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET).toBeDefined()
  })

  it('should be the standard refraction at the horizon of the almanac convention of moonrise and moonset', () => {
    expect(LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET).toBe(0.5667)
  })

  it('should be the 34 arcminutes of Meeus to the precision it is stated to', () => {
    // Meeus states the standard refraction at the horizon as 34', e.g., 0.5667° to four places:
    expect(LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET).toBeCloseTo(34 / 60, 4)
  })

  it('should be positive, e.g., a refraction that raises the apparent place of the Moon', () => {
    expect(LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET).toBeGreaterThan(0)
  })

  it('should leave the ~16 arcminute semidiameter of the Sun within the solar standard altitude', () => {
    // The solar standard altitude of -0.8333° is the standard refraction at the horizon and the ~16'
    // semidiameter of the Sun, and so the two differ by the semidiameter alone:
    expect(
      SOLAR_STANDARD_ALTITUDE_OF_RISE_AND_SET + LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET
    ).toBeCloseTo(-16 / 60, 3)
  })
})

/*****************************************************************************************************************/

describe('getMoonrise', () => {
  it('should be defined', () => {
    expect(getMoonrise).toBeDefined()
  })

  it('should return the moonrise of the standard almanac convention for the given date', () => {
    const moonrise = getMoonrise(datetime, { latitude: 49.914425, longitude: -6.315165 })
    expect(moonrise?.toISOString()).toBe('2021-05-14T06:08:29.143Z')
  })

  it('should return an earlier moonrise for an observer at an elevation', () => {
    // The elevation of the observer depresses the horizon below the astronomical horizon, and
    // so the Moon reaches it earlier as it rises:
    const moonrise = getMoonrise(datetime, {
      latitude: 49.914425,
      longitude: -6.315165,
      elevation: 2000
    })

    expect(moonrise?.toISOString()).toBe('2021-05-14T05:57:38.093Z')

    expect(moonrise?.getTime()).toBeLessThan(
      getMoonrise(datetime, { latitude: 49.914425, longitude: -6.315165 })?.getTime() ?? Number.NaN
    )
  })

  it.each([
    {
      name: 'the Isles of Scilly on the 14th of May 2021',
      observer: { latitude: 49.914425, longitude: -6.315165 },
      datetime: '2021-05-14T00:00:00.000Z',
      moonrise: '2021-05-14T06:07:00.000Z'
    },
    {
      name: 'Mauna Kea on the 11th of May 2021',
      observer: { latitude: 19.820611, longitude: -155.468094 },
      datetime: '2021-05-11T00:00:00.000Z',
      moonrise: '2021-05-11T15:52:00.000Z'
    },
    {
      name: 'Mauna Kea on the 14th of May 2021',
      observer: { latitude: 19.820611, longitude: -155.468094 },
      datetime: '2021-05-14T00:00:00.000Z',
      moonrise: '2021-05-14T17:57:00.000Z'
    },
    {
      name: 'Mauna Kea on the 15th of May 2021',
      observer: { latitude: 19.820611, longitude: -155.468094 },
      datetime: '2021-05-15T00:00:00.000Z',
      moonrise: '2021-05-15T18:46:00.000Z'
    },
    {
      name: 'Mauna Kea on the 20th of May 2021',
      observer: { latitude: 19.820611, longitude: -155.468094 },
      datetime: '2021-05-20T00:00:00.000Z',
      moonrise: '2021-05-20T23:24:00.000Z'
    },
    {
      name: 'Mauna Kea on the 26th of May 2021',
      observer: { latitude: 19.820611, longitude: -155.468094 },
      datetime: '2021-05-26T00:00:00.000Z',
      moonrise: '2021-05-26T04:33:00.000Z'
    },
    {
      name: 'Greenwich on the 15th of December 2021',
      observer: { latitude: 51.4778, longitude: -0.0015 },
      datetime: '2021-12-15T00:00:00.000Z',
      moonrise: '2021-12-15T13:57:00.000Z'
    },
    {
      name: 'Greenwich on the 16th of December 2021',
      observer: { latitude: 51.4778, longitude: -0.0015 },
      datetime: '2021-12-16T00:00:00.000Z',
      moonrise: '2021-12-16T14:15:00.000Z'
    },
    {
      name: 'Greenwich on the 26th of December 2021',
      observer: { latitude: 51.4778, longitude: -0.0015 },
      datetime: '2021-12-26T00:00:00.000Z',
      moonrise: '2021-12-26T23:48:00.000Z'
    },
    {
      name: 'Greenwich on the 28th of December 2021',
      observer: { latitude: 51.4778, longitude: -0.0015 },
      datetime: '2021-12-28T00:00:00.000Z',
      moonrise: '2021-12-28T01:07:00.000Z'
    },
    {
      name: 'Paranal on the 27th of February 2023',
      observer: { latitude: -24.6272, longitude: -70.4042 },
      datetime: '2023-02-27T00:00:00.000Z',
      moonrise: '2023-02-27T17:50:00.000Z'
    },
    {
      name: 'Paranal on the 28th of February 2023',
      observer: { latitude: -24.6272, longitude: -70.4042 },
      datetime: '2023-02-28T00:00:00.000Z',
      moonrise: '2023-02-28T18:46:00.000Z'
    },
    {
      name: 'Tromsø on the 3rd of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-03T00:00:00.000Z',
      moonrise: '2025-01-03T11:00:00.000Z'
    },
    {
      name: 'Tromsø on the 4th of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-04T00:00:00.000Z',
      moonrise: '2025-01-04T10:22:00.000Z'
    },
    {
      name: 'Tromsø on the 5th of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-05T00:00:00.000Z',
      moonrise: '2025-01-05T09:54:00.000Z'
    },
    {
      name: 'Tromsø on the 6th of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-06T00:00:00.000Z',
      moonrise: '2025-01-06T09:28:00.000Z'
    },
    {
      name: 'Tromsø on the 7th of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-07T00:00:00.000Z',
      moonrise: '2025-01-07T08:58:00.000Z'
    },
    {
      name: 'Tromsø on the 8th of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-08T00:00:00.000Z',
      moonrise: '2025-01-08T08:17:00.000Z'
    }
  ])(
    'should agree with the moonrise of the USNO to within two minutes at $name',
    ({ observer, datetime, moonrise }) => {
      // The USNO states the moonrise to the nearest minute, for the upper limb of the Moon at the
      // horizon under the standard refraction of 34', which the lunar theory of the module resolves
      // to within ~2 minutes, away from a grazing rise:
      const rise = getMoonrise(new Date(datetime), observer)

      expect(rise).toBeInstanceOf(Date)

      expect(
        Math.abs((rise?.getTime() ?? Number.NaN) - new Date(moonrise).getTime())
      ).toBeLessThanOrEqual(120000)
    }
  )

  it('should return a grazing moonrise to within ten minutes of the USNO', () => {
    // For Tromsø the USNO gives a moonrise at 12:27 on the 2nd of January 2025, where the Moon is up
    // for less than two hours:
    const rise = getMoonrise(new Date('2025-01-02T00:00:00.000Z'), {
      latitude: 69.6492,
      longitude: 18.9553
    })

    // N.B. A grazing rise is resolved where the altitude of the Moon changes at its slowest, and so
    // the error of the lunar theory displaces it by minutes rather than by seconds:
    expect(
      Math.abs((rise?.getTime() ?? Number.NaN) - new Date('2025-01-02T12:27:00.000Z').getTime())
    ).toBeLessThanOrEqual(600000)
  })

  it('should return null on the day of the month on which the Moon does not rise', () => {
    // For Greenwich the USNO gives a moonrise at 23:48 on the 26th of December 2021, and the next at
    // 01:07 on the 28th, and so the Moon does not rise at all on the 27th:
    const moonrise = getMoonrise(new Date('2021-12-27T00:00:00.000Z'), {
      latitude: 51.4778,
      longitude: -0.0015
    })

    expect(moonrise).toBeNull()
  })

  it('should return null for an observer for whom the Moon stays below the horizon', () => {
    // For Tromsø the USNO gives the Moon as continuously below the horizon on the 1st of January 2025:
    const moonrise = getMoonrise(new Date('2025-01-01T00:00:00.000Z'), {
      latitude: 69.6492,
      longitude: 18.9553
    })

    expect(moonrise).toBeNull()
  })

  it('should return null for an observer for whom the Moon stays above the horizon', () => {
    // For Tromsø the USNO gives the Moon as continuously above the horizon on the 10th of January 2025:
    const moonrise = getMoonrise(new Date('2025-01-10T00:00:00.000Z'), {
      latitude: 69.6492,
      longitude: 18.9553
    })

    expect(moonrise).toBeNull()
  })

  it('should return the same moonrise for any time of the given date, with the day taken in UTC', () => {
    const observer = { latitude: 49.914425, longitude: -6.315165 }

    const moonrise = getMoonrise(new Date('2021-05-14T00:00:00.000Z'), observer)

    expect(getMoonrise(new Date('2021-05-14T12:00:00.000Z'), observer)).toEqual(moonrise)

    expect(getMoonrise(new Date('2021-05-14T23:59:59.999Z'), observer)).toEqual(moonrise)
  })

  it('should return a moonrise within the given date, with the day taken in UTC', () => {
    // For Greenwich the USNO gives a moonrise at 23:48 on the 26th of December 2021, the last minutes
    // of the day:
    const moonrise = getMoonrise(new Date('2021-12-26T00:00:00.000Z'), {
      latitude: 51.4778,
      longitude: -0.0015
    })

    expect(moonrise?.getTime()).toBeGreaterThanOrEqual(
      new Date('2021-12-26T00:00:00.000Z').getTime()
    )

    expect(moonrise?.getTime()).toBeLessThan(new Date('2021-12-27T00:00:00.000Z').getTime())
  })

  it('should be the instant at which the Moon reaches the standard altitude of moonrise', () => {
    // The Isles of Scilly, at sea level, so that the horizon is not depressed by the elevation of the
    // observer:
    const observer = { latitude: 49.914425, longitude: -6.315165 }

    const moonrise = getMoonrise(datetime, observer) as Date

    // The geocentric altitude of the centre of the Moon at moonrise is h0 = 0.7275π - 34' (Meeus, Chapter 15):
    const h0 =
      0.7275 * getLunarHorizontalParallax(moonrise) - LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET

    // The Moon is referred to the mean equator and equinox of the date, and so it is rotated by the nutation
    // to the true equator and equinox of the date, against which the apparent hour angle is taken:
    const target = getLunarEquatorialCoordinate(moonrise)

    const correction = getCorrectionToEquatorialForNutation(moonrise, target)

    const { alt } = convertEquatorialToHorizontal(moonrise, observer, {
      ra: target.ra + correction.ra,
      dec: target.dec + correction.dec
    })

    expect(alt).toBeCloseTo(h0, 3)
  })

  it.each([
    {
      name: 'a latitude that is not a number',
      observer: { latitude: Number.NaN, longitude: -6.315165 }
    },
    {
      name: 'a longitude that is not a number',
      observer: { latitude: 49.914425, longitude: Number.NaN }
    },
    {
      name: 'an elevation that is not finite',
      observer: { latitude: 49.914425, longitude: -6.315165, elevation: Number.POSITIVE_INFINITY }
    }
  ])('should return null for an observer with $name', ({ observer }) => {
    expect(getMoonrise(datetime, observer)).toBeNull()
  })

  it('should return null for a datetime that is not a valid date', () => {
    expect(
      getMoonrise(new Date(Number.NaN), { latitude: 49.914425, longitude: -6.315165 })
    ).toBeNull()
  })

  it('should not modify the datetime given by the caller', () => {
    const when = new Date('2021-05-14T00:00:00.000+00:00')
    getMoonrise(when, { latitude: 49.914425, longitude: -6.315165 })
    expect(when).toEqual(new Date('2021-05-14T00:00:00.000+00:00'))
  })
})

/*****************************************************************************************************************/

describe('getMoonset', () => {
  it('should be defined', () => {
    expect(getMoonset).toBeDefined()
  })

  it('should return the moonset of the standard almanac convention for the given date', () => {
    const moonset = getMoonset(datetime, { latitude: 49.914425, longitude: -6.315165 })
    expect(moonset?.toISOString()).toBe('2021-05-14T23:02:11.726Z')
  })

  it('should return a later moonset for an observer at an elevation', () => {
    // The elevation of the observer depresses the horizon below the astronomical horizon, and
    // so the Moon reaches it later as it sets:
    const moonset = getMoonset(datetime, {
      latitude: 49.914425,
      longitude: -6.315165,
      elevation: 2000
    })

    expect(moonset?.toISOString()).toBe('2021-05-14T23:13:33.830Z')

    expect(moonset?.getTime()).toBeGreaterThan(
      getMoonset(datetime, { latitude: 49.914425, longitude: -6.315165 })?.getTime() ?? Number.NaN
    )
  })

  it('should return a moonrise and moonset in the order of the day', () => {
    const observer = { latitude: 49.914425, longitude: -6.315165 }

    const moonrise = getMoonrise(datetime, observer) as Date
    const moonset = getMoonset(datetime, observer) as Date

    expect(moonrise.getTime()).toBeLessThan(moonset.getTime())
  })

  it.each([
    {
      name: 'the Isles of Scilly on the 14th of May 2021',
      observer: { latitude: 49.914425, longitude: -6.315165 },
      datetime: '2021-05-14T00:00:00.000Z',
      moonset: '2021-05-14T23:03:00.000Z'
    },
    {
      name: 'Mauna Kea on the 11th of May 2021',
      observer: { latitude: 19.820611, longitude: -155.468094 },
      datetime: '2021-05-11T00:00:00.000Z',
      moonset: '2021-05-11T04:14:00.000Z'
    },
    {
      name: 'Mauna Kea on the 14th of May 2021',
      observer: { latitude: 19.820611, longitude: -155.468094 },
      datetime: '2021-05-14T00:00:00.000Z',
      moonset: '2021-05-14T06:49:00.000Z'
    },
    {
      name: 'Mauna Kea on the 15th of May 2021',
      observer: { latitude: 19.820611, longitude: -155.468094 },
      datetime: '2021-05-15T00:00:00.000Z',
      moonset: '2021-05-15T07:41:00.000Z'
    },
    {
      name: 'Mauna Kea on the 20th of May 2021',
      observer: { latitude: 19.820611, longitude: -155.468094 },
      datetime: '2021-05-20T00:00:00.000Z',
      moonset: '2021-05-20T11:35:00.000Z'
    },
    {
      name: 'Mauna Kea on the 26th of May 2021',
      observer: { latitude: 19.820611, longitude: -155.468094 },
      datetime: '2021-05-26T00:00:00.000Z',
      moonset: '2021-05-26T15:58:00.000Z'
    },
    {
      name: 'Greenwich on the 10th of December 2021',
      observer: { latitude: 51.4778, longitude: -0.0015 },
      datetime: '2021-12-10T00:00:00.000Z',
      moonset: '2021-12-10T23:15:00.000Z'
    },
    {
      name: 'Greenwich on the 12th of December 2021',
      observer: { latitude: 51.4778, longitude: -0.0015 },
      datetime: '2021-12-12T00:00:00.000Z',
      moonset: '2021-12-12T00:30:00.000Z'
    },
    {
      name: 'Greenwich on the 15th of December 2021',
      observer: { latitude: 51.4778, longitude: -0.0015 },
      datetime: '2021-12-15T00:00:00.000Z',
      moonset: '2021-12-15T04:03:00.000Z'
    },
    {
      name: 'Greenwich on the 16th of December 2021',
      observer: { latitude: 51.4778, longitude: -0.0015 },
      datetime: '2021-12-16T00:00:00.000Z',
      moonset: '2021-12-16T05:13:00.000Z'
    },
    {
      name: 'Paranal on the 27th of February 2023',
      observer: { latitude: -24.6272, longitude: -70.4042 },
      datetime: '2023-02-27T00:00:00.000Z',
      moonset: '2023-02-27T03:43:00.000Z'
    },
    {
      name: 'Paranal on the 28th of February 2023',
      observer: { latitude: -24.6272, longitude: -70.4042 },
      datetime: '2023-02-28T00:00:00.000Z',
      moonset: '2023-02-28T04:28:00.000Z'
    },
    {
      name: 'Tromsø on the 3rd of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-03T00:00:00.000Z',
      moonset: '2025-01-03T17:25:00.000Z'
    },
    {
      name: 'Tromsø on the 4th of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-04T00:00:00.000Z',
      moonset: '2025-01-04T19:44:00.000Z'
    },
    {
      name: 'Tromsø on the 5th of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-05T00:00:00.000Z',
      moonset: '2025-01-05T21:54:00.000Z'
    },
    {
      name: 'Tromsø on the 7th of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-07T00:00:00.000Z',
      moonset: '2025-01-07T00:05:00.000Z'
    },
    {
      name: 'Tromsø on the 8th of January 2025',
      observer: { latitude: 69.6492, longitude: 18.9553 },
      datetime: '2025-01-08T00:00:00.000Z',
      moonset: '2025-01-08T02:31:00.000Z'
    }
  ])(
    'should agree with the moonset of the USNO to within two minutes at $name',
    ({ observer, datetime, moonset }) => {
      // The USNO states the moonset to the nearest minute, for the upper limb of the Moon at the
      // horizon under the standard refraction of 34', which the lunar theory of the module resolves
      // to within ~2 minutes, away from a grazing set:
      const set = getMoonset(new Date(datetime), observer)

      expect(set).toBeInstanceOf(Date)

      expect(
        Math.abs((set?.getTime() ?? Number.NaN) - new Date(moonset).getTime())
      ).toBeLessThanOrEqual(120000)
    }
  )

  it('should return a grazing moonset to within ten minutes of the USNO', () => {
    // For Tromsø the USNO gives a moonrise at 12:27 and a moonset at 14:11 on the 2nd of January 2025,
    // where the Moon is up for less than two hours:
    const observer = { latitude: 69.6492, longitude: 18.9553 }

    const set = getMoonset(new Date('2025-01-02T00:00:00.000Z'), observer)

    // N.B. A grazing set is resolved where the altitude of the Moon changes at its slowest, and so
    // the error of the lunar theory displaces it by minutes rather than by seconds:
    expect(
      Math.abs((set?.getTime() ?? Number.NaN) - new Date('2025-01-02T14:11:00.000Z').getTime())
    ).toBeLessThanOrEqual(600000)

    expect(set?.getTime()).toBeGreaterThan(
      getMoonrise(new Date('2025-01-02T00:00:00.000Z'), observer)?.getTime() ?? Number.NaN
    )
  })

  it('should return null on the day of the month on which the Moon does not set', () => {
    // For Greenwich the USNO gives a moonset at 23:15 on the 10th of December 2021, and the next at
    // 00:30 on the 12th, and so the Moon does not set at all on the 11th:
    const moonset = getMoonset(new Date('2021-12-11T00:00:00.000Z'), {
      latitude: 51.4778,
      longitude: -0.0015
    })

    expect(moonset).toBeNull()
  })

  it('should return null for an observer for whom the Moon stays below the horizon', () => {
    // For Tromsø the USNO gives the Moon as continuously below the horizon on the 1st of January 2025:
    const moonset = getMoonset(new Date('2025-01-01T00:00:00.000Z'), {
      latitude: 69.6492,
      longitude: 18.9553
    })

    expect(moonset).toBeNull()
  })

  it('should return null for an observer for whom the Moon stays above the horizon', () => {
    // For Tromsø the USNO gives the Moon as continuously above the horizon on the 10th of January 2025:
    const moonset = getMoonset(new Date('2025-01-10T00:00:00.000Z'), {
      latitude: 69.6492,
      longitude: 18.9553
    })

    expect(moonset).toBeNull()
  })

  it('should return the same moonset for any time of the given date, with the day taken in UTC', () => {
    const observer = { latitude: 49.914425, longitude: -6.315165 }

    const moonset = getMoonset(new Date('2021-05-14T00:00:00.000Z'), observer)

    expect(getMoonset(new Date('2021-05-14T12:00:00.000Z'), observer)).toEqual(moonset)

    expect(getMoonset(new Date('2021-05-14T23:59:59.999Z'), observer)).toEqual(moonset)
  })

  it('should return a moonset within the given date, with the day taken in UTC', () => {
    // For Tromsø the USNO gives a moonset at 00:05 on the 7th of January 2025, the first minutes of
    // the day:
    const moonset = getMoonset(new Date('2025-01-07T00:00:00.000Z'), {
      latitude: 69.6492,
      longitude: 18.9553
    })

    expect(moonset?.getTime()).toBeGreaterThanOrEqual(
      new Date('2025-01-07T00:00:00.000Z').getTime()
    )

    expect(moonset?.getTime()).toBeLessThan(new Date('2025-01-08T00:00:00.000Z').getTime())
  })

  it('should be the instant at which the Moon reaches the standard altitude of moonset', () => {
    // The Isles of Scilly, at sea level, so that the horizon is not depressed by the elevation of the
    // observer:
    const observer = { latitude: 49.914425, longitude: -6.315165 }

    const moonset = getMoonset(datetime, observer) as Date

    // The geocentric altitude of the centre of the Moon at moonset is h0 = 0.7275π - 34' (Meeus, Chapter 15):
    const h0 =
      0.7275 * getLunarHorizontalParallax(moonset) - LUNAR_STANDARD_REFRACTION_OF_RISE_AND_SET

    // The Moon is referred to the mean equator and equinox of the date, and so it is rotated by the nutation
    // to the true equator and equinox of the date, against which the apparent hour angle is taken:
    const target = getLunarEquatorialCoordinate(moonset)

    const correction = getCorrectionToEquatorialForNutation(moonset, target)

    const { alt } = convertEquatorialToHorizontal(moonset, observer, {
      ra: target.ra + correction.ra,
      dec: target.dec + correction.dec
    })

    expect(alt).toBeCloseTo(h0, 3)
  })

  it.each([
    {
      name: 'a latitude that is not a number',
      observer: { latitude: Number.NaN, longitude: -6.315165 }
    },
    {
      name: 'a longitude that is not a number',
      observer: { latitude: 49.914425, longitude: Number.NaN }
    },
    {
      name: 'an elevation that is not finite',
      observer: { latitude: 49.914425, longitude: -6.315165, elevation: Number.POSITIVE_INFINITY }
    }
  ])('should return null for an observer with $name', ({ observer }) => {
    expect(getMoonset(datetime, observer)).toBeNull()
  })

  it('should return null for a datetime that is not a valid date', () => {
    expect(
      getMoonset(new Date(Number.NaN), { latitude: 49.914425, longitude: -6.315165 })
    ).toBeNull()
  })

  it('should not modify the datetime given by the caller', () => {
    const when = new Date('2021-05-14T00:00:00.000+00:00')
    getMoonset(when, { latitude: 49.914425, longitude: -6.315165 })
    expect(when).toEqual(new Date('2021-05-14T00:00:00.000+00:00'))
  })
})

/*****************************************************************************************************************/
