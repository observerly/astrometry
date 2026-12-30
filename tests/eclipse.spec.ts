/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/epoch
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { describe, expect, it } from 'vitest'

import {
  getJulianDate,
  getLunarEclipse,
  getLunarSarosNumber,
  getSolarEclipse,
  getSolarSarosNumber,
  isLunarEclipse,
  isSolarEclipse
} from '../src'

/*****************************************************************************************************************/

// For testing we need to specify a date because most calculations are
// differential w.r.t a time component. We set it to the author's birthday:
const datetime = new Date('2021-04-01T00:00:00.000+00:00')

// For testing we will fix the latitude to be Manua Kea, Hawaii, US
const latitude = 19.820611

// For testing we will fix the longitude to be Manua Kea, Hawaii, US:
const longitude = -155.468094

/*****************************************************************************************************************/

describe('getLunarEclipse', () => {
  it('should be defined', () => {
    expect(getLunarEclipse).toBeDefined()
  })

  it('should return the lunar eclipse of 15th June 1973', () => {
    // Give me a location in Naples, Italy:
    const observer = {
      latitude: 40.8518,
      longitude: 14.2681,
      elevation: 0
    }

    const datetime = new Date('1973-06-15T20:50:41Z')

    const eclipse = getLunarEclipse(datetime, observer)

    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a lunar eclipse')
    }

    expect(eclipse.type).toBe('penumbral')
    expect(eclipse.magnitude).toBeLessThan(1)
    expect(eclipse.magnitude).toBeCloseTo(0.4625)
    expect(eclipse.γ).toBeCloseTo(-1.3216)
  })

  it('should resolve the lunar eclipse of 15th June 1973 at the Terrestrial Time of the given date', () => {
    // Give me a location in Naples, Italy:
    const observer = {
      latitude: 40.8518,
      longitude: 14.2681,
      elevation: 0
    }

    // 1973 June 15 20:50:41 UTC is 20:51:25.184 TT, e.g., TT − UTC = 12 s + 32.184 s, and so the number of Julian
    // centuries since J2000.0 is T = −0.2654519085152219, e.g., for k = −328.5,
    // Ω = 124.7746 − 1.56375588 k + 0.0020672 T² + 0.00000215 T³ (mod 360):
    const datetime = new Date('1973-06-15T20:50:41Z')

    const eclipse = getLunarEclipse(datetime, observer)

    if (!eclipse) {
      throw new Error('Expected a lunar eclipse')
    }

    expect(eclipse.k).toBe(-328.5)
    expect(eclipse.Ω).toBeCloseTo(278.4685522044447, 12)
  })

  it('should return the lunar eclipse of 21st January 2000', () => {
    // Give me a location in New Mexico, USA:
    const observer = {
      latitude: 35.0844,
      longitude: -106.6506,
      elevation: 0
    }

    const datetime = new Date('2000-01-21T04:44:34Z')
    const eclipse = getLunarEclipse(datetime, observer)
    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.type).toBe('total')
    expect(eclipse.magnitude).toBeGreaterThan(1)
    expect(eclipse.magnitude).toBeCloseTo(1.3246)
    expect(eclipse.γ).toBeCloseTo(-0.2995)
  })

  it('should return the lunar eclipse of 7th Huly 2009', () => {
    // Give me a location in New York, USA:
    const observer = {
      latitude: 40.7128,
      longitude: -74.006,
      elevation: 0
    }

    const datetime = new Date('2009-07-07T07:22:00Z')

    const eclipse = getLunarEclipse(datetime, observer)

    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a lunar eclipse')
    }

    expect(eclipse.type).toBe('penumbral')
    expect(eclipse.magnitude).toBeLessThan(1)
    expect(eclipse.magnitude).toBeCloseTo(0.1488)
    expect(eclipse.γ).toBeCloseTo(-1.4915)
  })

  it('should return the lunar eclipse of 7th August 2017', () => {
    // Give me a location in New Dehli, India:
    const observer = {
      latitude: 28.6139,
      longitude: 77.209,
      elevation: 0
    }

    const datetime = new Date('2017-08-07T18:20:00Z')
    const eclipse = getLunarEclipse(datetime, observer)
    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.type).toBe('partial')
    expect(eclipse.magnitude).toBeLessThan(1)
    expect(eclipse.magnitude).toBeCloseTo(0.2464)
    expect(eclipse.γ).toBeCloseTo(0.8668)
  })

  it.each([
    ['2022-11-08', '2022-11-08T10:59:03Z'],
    ['2025-03-14', '2025-03-14T06:58:43Z'],
    ['2029-12-20', '2029-12-20T22:42:08Z']
  ])('should return the maximum of the lunar eclipse of %s in UTC', (date, reference) => {
    // The maximum of Meeus is a Julian Ephemeris Day, referred to Terrestrial Time (TT), and so it is
    // carried onto UTC by TT − UTC, e.g., ~69 seconds. The reference is the closest approach of the
    // Moon to the anti-solar point, e.g., the axis of the Earth's shadow (ERFA moon98 and epv00):
    const observer = {
      latitude: 0,
      longitude: 0,
      elevation: 0
    }

    const eclipse = getLunarEclipse(new Date(`${date}T00:00:00Z`), observer)

    if (!eclipse) {
      throw new Error('Expected a lunar eclipse')
    }

    // The maximum is within the accuracy of the method, of up to ~1 minute, of the reference:
    expect(Math.abs(eclipse.maximum.getTime() - new Date(reference).getTime())).toBeLessThan(60000)
  })

  it.each([
    {
      name: 'the lunar eclipse of September 1969',
      maximum: '1969-09-25T20:10:04Z',
      γ: 1.0663
    },
    {
      name: 'the lunar eclipse of April 1977',
      maximum: '1977-04-04T04:19:03Z',
      γ: -0.91404
    },
    {
      name: 'the lunar eclipse of October 1987',
      maximum: '1987-10-07T04:02:01Z',
      γ: 1.01958
    },
    {
      name: 'the lunar eclipse of October 2005',
      maximum: '2005-10-17T12:03:52Z',
      γ: 0.98019
    },
    {
      name: 'the lunar eclipse of April 2013',
      maximum: '2013-04-25T20:08:22Z',
      γ: -1.01153
    },
    {
      name: 'the lunar eclipse of October 2023',
      maximum: '2023-10-28T20:14:36Z',
      γ: 0.94758
    },
    {
      name: 'the lunar eclipse of November 2041',
      maximum: '2041-11-08T04:34:25Z',
      γ: 0.92169
    },
    {
      name: 'the lunar eclipse of May 2049',
      maximum: '2049-05-17T11:26:17Z',
      γ: -1.13326
    }
  ])(
    'should agree with the γ of the Moon from the shadow axis of ERFA moon98 and epv00 for $name',
    ({ maximum, γ }) => {
      // The least distance of the centre of the Moon from the axis of the shadow of the Earth (in
      // equatorial radii of the Earth), signed north of it, of ERFA moon98 and epv00:
      const eclipse = getLunarEclipse(new Date(maximum), { latitude: 0, longitude: 0 })

      if (!eclipse) {
        throw new Error('Expected a lunar eclipse')
      }

      expect(Math.abs(eclipse.γ - γ)).toBeLessThan(0.0015)
    }
  )

  it.each([
    {
      name: 'the penumbral lunar eclipse of August 1969',
      maximum: '1969-08-27T10:48:04Z',
      γ: -1.54009
    }
  ])(
    'should return the lunar eclipse inside the penumbral limit of ERFA moon98 and epv00 for $name',
    ({ maximum }) => {
      // The γ of ERFA moon98 and epv00 lies inside the penumbral limit, e.g., |γ| < 1.5573 + u:
      expect(getLunarEclipse(new Date(maximum), { latitude: 0, longitude: 0 })).not.toBe(false)
    }
  )

  it.each([
    {
      name: 'the total lunar eclipse of July 2000',
      maximum: '2000-07-16T13:56:12Z',
      γ: 0.0298,
      isCentral: true
    },
    {
      name: 'the total lunar eclipse of June 2011',
      maximum: '2011-06-15T20:13:09Z',
      γ: 0.0904,
      isCentral: true
    },
    {
      name: 'the total lunar eclipse of July 2018',
      maximum: '2018-07-27T20:22:27Z',
      γ: 0.1165,
      isCentral: true
    },
    {
      name: 'the total lunar eclipse of June 2029',
      maximum: '2029-06-26T03:22:56Z',
      γ: 0.0132,
      isCentral: true
    },
    {
      name: 'the total lunar eclipse of January 2019',
      maximum: '2019-01-21T05:12:52Z',
      γ: 0.3691,
      isCentral: false
    },
    {
      name: 'the total lunar eclipse of March 2025',
      maximum: '2025-03-14T06:59:23Z',
      γ: 0.3481,
      isCentral: false
    },
    {
      name: 'the total lunar eclipse of May 2021',
      maximum: '2021-05-26T11:19:21Z',
      γ: 0.477,
      isCentral: false
    },
    {
      name: 'the partial lunar eclipse of September 2024',
      maximum: '2024-09-18T02:44:58Z',
      γ: -0.9792,
      isCentral: false
    }
  ])(
    'should resolve whether the axis of the shadow of the Earth crosses the Moon of ERFA moon98 and epv00 for $name',
    ({ maximum, isCentral }) => {
      // The lunar eclipse is central where the axis of the shadow of the Earth passes through the
      // disc of the Moon, e.g., |γ| of ERFA moon98 and epv00 is less than the radius of the Moon of
      // ~0.2725 equatorial radii of the Earth:
      const eclipse = getLunarEclipse(new Date(maximum), { latitude: 0, longitude: 0 })

      if (!eclipse) {
        throw new Error('Expected a lunar eclipse')
      }

      expect(eclipse.isCentral).toBe(isCentral)
    }
  )

  it.each([
    ['-1999 Jun 26', '-001999-06-09T14:13:28Z', -49455.5, 'penumbral', -1.0981],
    ['-1998 May 17', '-001998-04-30T05:47:36Z', -49444.5, 'partial', 0.8988],
    ['-1997 May 06', '-001997-04-19T18:57:01Z', -49432.5, 'total', 0.1003],
    ['-1989 Jun 06', '-001989-05-20T14:31:12Z', -49332.5, 'total', 0.4062],
    ['-1950 Apr 27', '-001950-04-10T17:47:12Z', -48851.5, 'total', -0.056],
    ['-1931 Oct 20', '-001931-10-03T22:30:56Z', -48610.5, 'partial', -0.7511],
    ['-1799 Mar 09', '-001799-02-22T18:46:06Z', -46985.5, 'partial', -0.7436],
    ['-1782 Oct 23', '-001782-10-08T13:00:22Z', -46767.5, 'penumbral', -1.2883],
    ['-1773 Oct 14', '-001773-09-29T10:44:03Z', -46656.5, 'total', -0.1217],
    ['-1709 May 03', '-001709-04-18T03:36:10Z', -45870.5, 'penumbral', -1.1322],
    ['-1699 May 11', '-001699-04-27T14:36:06Z', -45746.5, 'penumbral', -1.006],
    ['-1690 May 02', '-001690-04-18T10:39:50Z', -45635.5, 'partial', -0.4559],
    ['-1672 Nov 06', '-001672-10-23T10:40:38Z', -45406.5, 'total', 0.1452],
    ['-1653 May 13', '-001653-04-29T05:47:00Z', -45177.5, 'total', 0.1691],
    ['-1634 May 13', '-001634-04-29T02:25:16Z', -44942.5, 'partial', 0.8361],
    ['-1615 May 13', '-001615-04-29T02:56:56Z', -44707.5, 'penumbral', 1.472]
  ])(
    'should return the ancient lunar eclipse of %s in the catalogue of NASA',
    (_, iso, k, type, γ) => {
      // The reference is the "Five Millennium Catalog of Lunar Eclipses" of Espenak & Meeus (NASA), whose
      // Julian calendar date is given here in the proleptic Gregorian calendar, and whose lunation number is
      // that of the New Moon half a lunation before k:
      const eclipse = getLunarEclipse(new Date(iso), { latitude: 0, longitude: 0, elevation: 0 })

      expect(eclipse).not.toBe(false)

      if (!eclipse) {
        throw new Error('Expected a lunar eclipse')
      }

      expect(eclipse.k).toBe(k)
      expect(eclipse.type).toBe(type)
      expect(Math.abs(eclipse.γ - γ)).toBeLessThan(0.006)

      // The maximum is within 10 minutes of the reference, both of them in Terrestrial Time (TT):
      expect(Math.abs(eclipse.JD - getJulianDate(new Date(iso)))).toBeLessThan(10 / 1440)
    }
  )
})

/*****************************************************************************************************************/

describe('getSolarEclipse', () => {
  it('should be defined', () => {
    expect(getSolarEclipse).toBeDefined()
  })

  it('should return the solar eclipse of 21st May 1993', () => {
    // Give me a location in Vancouver Island, Canada:
    const observer = {
      latitude: 49.2827,
      longitude: -123.1207,
      elevation: 0
    }

    const datetime = new Date('1993-05-21T14:16:00Z')
    const eclipse = getSolarEclipse(datetime, observer)
    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.type).toBe('partial')
    expect(eclipse.magnitude).toBeLessThan(1)
    expect(eclipse.magnitude).toBeCloseTo(0.7353)
    expect(eclipse.γ).toBeCloseTo(1.1371)
  })

  it('should resolve the solar eclipse of 21st May 1993 at the Terrestrial Time of the given date', () => {
    // Give me a location in Vancouver Island, Canada:
    const observer = {
      latitude: 49.2827,
      longitude: -123.1207,
      elevation: 0
    }

    // 1993 May 21 14:16:00 UTC is 14:16:59.184 TT, e.g., TT − UTC = 27 s + 32.184 s, and so the number of Julian
    // centuries since J2000.0 is T = −0.066143870514873, e.g., for k = −82,
    // Ω = 124.7746 − 1.56375588 k + 0.0020672 T² + 0.00000215 T³ (mod 360):
    const datetime = new Date('1993-05-21T14:16:00Z')

    const eclipse = getSolarEclipse(datetime, observer)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.k).toBe(-82)
    expect(eclipse.Ω).toBeCloseTo(253.00259120340183, 13)
  })

  it('should return the solar eclipse of 11th August 1999', () => {
    // Give me an observer that is based in Truro, Cornwall, UK
    const observer = {
      latitude: 50.2632,
      longitude: -5.051,
      elevation: 0
    }

    const datetime = new Date('1999-08-11T11:04:00Z')
    const eclipse = getSolarEclipse(datetime, observer)
    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    console.log('11th August 1999', eclipse)

    expect(eclipse.type).toBe('total')
    expect(eclipse.magnitude).toBeGreaterThan(1)
    expect(eclipse.magnitude).toBeCloseTo(1.029)
    expect(eclipse.γ).toBeCloseTo(0.5063)
  })

  it('should resolve the solar eclipse of 11th August 1999 over St Agnes at the Terrestrial Time of the given date', () => {
    // Give me an observer that is based in St Agnes, Cornwall, UK:
    const observer = {
      latitude: 50.312,
      longitude: -5.204,
      elevation: 0
    }

    // 1999 August 11 11:04:00 UTC is 11:05:04.184 TT, e.g., TT − UTC = 32 s + 32.184 s, and so the number of Julian
    // centuries since J2000.0 is T = −0.003916171006667113, e.g., for k = −5,
    // Ω = 124.7746 − 1.56375588 k + 0.0020672 T² + 0.00000215 T³ (mod 360):
    const datetime = new Date('1999-08-11T11:04:00Z')

    const eclipse = getSolarEclipse(datetime, observer)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.k).toBe(-5)
    expect(eclipse.type).toBe('total')
    expect(eclipse.isCentral).toBe(true)
    expect(eclipse.magnitude).toBeCloseTo(1.029)
    expect(eclipse.γ).toBeCloseTo(0.5063)
    expect(eclipse.alt).toBeGreaterThan(0)
    expect(eclipse.Ω).toBeCloseTo(132.59337943170326, 13)
  })

  it('should return the solar eclipse of 14th December 2001', () => {
    const datetime = new Date('2001-12-14T20:53:00Z')
    const eclipse = getSolarEclipse(datetime, { latitude, longitude })
    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.type).toBe('annular')
    expect(eclipse.magnitude).toBeLessThan(1)
    expect(eclipse.magnitude).toBeCloseTo(0.968)
    expect(eclipse.γ).toBeCloseTo(0.4088)
  })

  it('should return the solar eclipse of 25th November 2011', () => {
    // Give me a location in Christchurch, New Zealand:
    const observer = {
      latitude: -43.5321,
      longitude: 172.6362,
      elevation: 0
    }

    const datetime = new Date('2011-11-25T06:20:00Z')
    const eclipse = getSolarEclipse(datetime, observer)
    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.type).toBe('partial')
    expect(eclipse.magnitude).toBeLessThan(1)
    expect(eclipse.magnitude).toBeCloseTo(0.9059)
    expect(eclipse.γ).toBeCloseTo(-1.053)
  })

  it('should return the solar eclipse of 20th May 2012', () => {
    const datetime = new Date('2012-05-20T23:52:00Z')
    const eclipse = getSolarEclipse(datetime, { latitude, longitude })
    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.type).toBe('annular')
    expect(eclipse.magnitude).toBeLessThan(1)
    expect(eclipse.magnitude).toBeCloseTo(0.944)
    expect(eclipse.γ).toBeCloseTo(0.4827)
  })

  it('should return the solar eclipse of 14th December 2020', () => {
    // Give me a location in Buenos Aires, Argentina:
    const observer = {
      latitude: -34.6037,
      longitude: -58.3816,
      elevation: 0
    }

    const datetime = new Date('2020-12-14T16:14:00Z')
    const eclipse = getSolarEclipse(datetime, observer)
    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.type).toBe('total')
    expect(eclipse.magnitude).toBeGreaterThan(1)
    expect(eclipse.magnitude).toBeCloseTo(1.025)
    expect(eclipse.γ).toBeCloseTo(-0.2942)
  })

  it('should not return a solar eclipse on 1st April 2021', () => {
    const eclipse = getSolarEclipse(datetime, { latitude, longitude })
    expect(eclipse).toBe(false)
  })

  it.each([
    ['2017-08-21', 36.97, -87.67, '2017-08-21T18:25:31Z'],
    ['2024-04-08', 25.3, -104.1, '2024-04-08T18:17:24Z'],
    ['2026-08-12', 65.2, -25.2, '2026-08-12T17:45:50Z']
  ])(
    'should return the maximum of the solar eclipse of %s in UTC',
    (date, latitude, longitude, reference) => {
      // The maximum of Meeus is a Julian Ephemeris Day, referred to Terrestrial Time (TT), and so it is
      // carried onto UTC by TT − UTC, e.g., ~69 seconds. The reference is the least geocentric separation
      // of the Moon from the Sun, e.g., the greatest eclipse (ERFA moon98 and epv00):
      const eclipse = getSolarEclipse(new Date(`${date}T00:00:00Z`), {
        latitude,
        longitude,
        elevation: 0
      })

      if (!eclipse) {
        throw new Error('Expected a solar eclipse')
      }

      // The maximum is within the accuracy of the method, of up to ~1 minute, of the reference:
      expect(Math.abs(eclipse.maximum.getTime() - new Date(reference).getTime())).toBeLessThan(
        60000
      )
    }
  )
  it.each([
    ['1991-01-15', -178, 'annular', 0.929],
    ['1991-07-11', -107, 'total', 1.08],
    ['1992-01-04', -166, 'annular', 0.918],
    ['1992-06-30', -3, 'total', 1.059],
    ['1994-05-10', -78, 'annular', 0.943],
    ['1994-11-03', -25, 'total', 1.054],
    ['1995-04-29', -83, 'annular', 0.95],
    ['1995-10-24', 112, 'total', 1.021],
    ['1997-03-09', 159, 'total', 1.042],
    ['1998-02-26', -82, 'total', 1.044],
    ['1998-08-22', 148, 'annular', 0.973],
    ['1999-02-16', 82, 'annular', 0.993],
    ['1999-08-11', 14, 'total', 1.029],
    ['2001-06-21', -1, 'total', 1.05],
    ['2001-12-14', -133, 'annular', 0.968],
    ['2002-06-10', -176, 'annular', 0.996],
    ['2002-12-04', 67, 'total', 1.024],
    ['2003-05-31', 118, 'annular', 0.938],
    ['2003-11-23', -162, 'total', 1.038],
    ['2005-04-08', -129, 'annular-total', 1.007],
    ['2005-10-03', 22, 'annular', 0.958],
    ['2006-03-29', 27, 'total', 1.052],
    ['2006-09-22', 5, 'annular', 0.935],
    ['2008-02-07', 121, 'annular', 0.965],
    ['2008-08-01', 24, 'total', 1.039],
    ['2009-01-26', 60, 'annular', 0.928],
    ['2009-07-22', 141, 'total', 1.08],
    ['2010-01-15', 73, 'annular', 0.919],
    ['2010-07-11', -114, 'total', 1.058],
    ['2012-05-20', -178, 'annular', 0.944],
    ['2012-11-13', -153, 'total', 1.05],
    ['2013-05-10', 174, 'annular', 0.954],
    ['2013-11-03', -12, 'annular-total', 1.016],
    ['2015-03-20', 33, 'total', 1.045],
    ['2016-03-09', 150, 'total', 1.045],
    ['2016-09-01', 43, 'annular', 0.974],
    ['2017-02-26', -44, 'annular', 0.992],
    ['2017-08-21', -96, 'total', 1.031],
    ['2019-07-02', -111, 'total', 1.046],
    ['2019-12-26', 100, 'annular', 0.97],
    ['2020-06-21', 80, 'annular', 0.994],
    ['2020-12-14', -64, 'total', 1.025],
    ['2021-06-10', 19, 'annular', 0.943],
    ['2021-12-04', 66, 'total', 1.037],
    ['2023-04-20', 116, 'annular-total', 1.013],
    ['2023-10-14', -90, 'annular', 0.952],
    ['2024-04-08', -95, 'total', 1.057],
    ['2024-10-02', -101, 'annular', 0.933],
    ['2026-02-17', -3, 'annular', 0.963],
    ['2026-08-12', -87, 'total', 1.039],
    ['2027-02-06', -60, 'annular', 0.928],
    ['2027-08-02', 28, 'total', 1.079],
    ['2028-01-26', -47, 'annular', 0.921],
    ['2028-07-22', 136, 'total', 1.056],
    ['2030-06-01', 83, 'annular', 0.944],
    ['2030-11-25', 77, 'total', 1.047]
  ])(
    'should return the magnitude of the central solar eclipse of %s at the surface of the Earth',
    (date, longitude, type, reference) => {
      // The magnitude of a central eclipse is the ratio of the apparent diameter of the Moon to that of the
      // Sun at greatest eclipse, as seen from the surface of the Earth and not from the fundamental plane
      // through the centre of the Earth. The reference is the "Five Millennium Canon of Solar Eclipses" of
      // Espenak & Meeus (NASA), for every central eclipse with a central line between 1991 and 2030, and
      // the observer is on the equator near to the meridian of the Sun at greatest eclipse:
      const eclipse = getSolarEclipse(new Date(`${date}T12:00:00Z`), {
        latitude: 0,
        longitude,
        elevation: 0
      })

      if (!eclipse) {
        throw new Error('Expected a solar eclipse')
      }

      expect(eclipse.isCentral).toBe(true)
      expect(eclipse.type).toBe(type)

      if (eclipse.magnitude === undefined) {
        throw new Error('Expected a magnitude for the solar eclipse')
      }

      // The magnitude is within the accuracy of the method, of up to ~0.002, of the reference:
      expect(Math.abs(eclipse.magnitude - reference)).toBeLessThan(0.002)

      // The Moon covers the Sun at greatest eclipse for a total and for an annular-total (hybrid) eclipse,
      // and it does not for an annular eclipse:
      if (type === 'annular') {
        expect(eclipse.magnitude).toBeLessThan(1)
      } else {
        expect(eclipse.magnitude).toBeGreaterThan(1)
      }
    }
  )

  it('should not correct the magnitude of the partial solar eclipse of 29th April 2014 to the surface of the Earth', () => {
    // The annular eclipse of 2014 April 29 is not central, e.g., |γ| > 0.9972, and so the axis of the shadow
    // of the Moon does not meet the surface of the Earth, and the magnitude is that of a partial eclipse:
    const eclipse = getSolarEclipse(new Date('2014-04-29T12:00:00Z'), {
      latitude: 0,
      longitude: 89,
      elevation: 0
    })

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.isCentral).toBe(false)
    expect(eclipse.type).toBe('partial')
    expect(eclipse.magnitude).toBeCloseTo(0.9863, 4)
  })

  it.each([
    {
      name: 'the solar eclipse of October 1996',
      maximum: '1996-10-12T14:02:50Z',
      γ: 1.12361
    },
    {
      name: 'the solar eclipse of April 2004',
      maximum: '2004-04-19T13:34:30Z',
      γ: -1.13317
    },
    {
      name: 'the solar eclipse of August 2018',
      maximum: '2018-08-11T09:46:54Z',
      γ: 1.14803
    },
    {
      name: 'the solar eclipse of June 2021',
      maximum: '2021-06-10T10:42:39Z',
      γ: 0.91581
    },
    {
      name: 'the solar eclipse of February 2026',
      maximum: '2026-02-17T12:12:40Z',
      γ: -0.97367
    },
    {
      name: 'the solar eclipse of May 2032',
      maximum: '2032-05-09T13:26:09Z',
      γ: -0.93788
    },
    {
      name: 'the solar eclipse of July 2036',
      maximum: '2036-07-23T10:31:34Z',
      γ: -1.4245
    },
    {
      name: 'the solar eclipse of August 2036',
      maximum: '2036-08-21T17:25:07Z',
      γ: 1.08282
    },
    {
      name: 'the solar eclipse of June 2039',
      maximum: '2039-06-21T17:12:26Z',
      γ: 0.83179
    }
  ])(
    'should agree with the γ of the shadow axis of ERFA moon98 and epv00 for $name',
    ({ maximum, γ }) => {
      // The least distance of the axis of the shadow of the Moon from the centre of the Earth (in
      // equatorial radii of the Earth), signed north of it, of ERFA moon98 and epv00:
      const eclipse = getSolarEclipse(new Date(maximum), { latitude: 0, longitude: 0 })

      if (!eclipse) {
        throw new Error('Expected a solar eclipse')
      }

      expect(Math.abs(eclipse.γ - γ)).toBeLessThan(0.001)
    }
  )

  it.each([
    ['-1999 Jun 12', '-001999-05-26T03:14:51Z', 180, -49456, 'total', -0.2701],
    ['-1999 Dec 05', '-001999-11-18T23:45:23Z', 180, -49450, 'annular', -0.2317],
    ['-1998 Nov 25', '-001998-11-08T05:57:03Z', 180, -49438, 'annular', -0.9045],
    ['-1997 May 22', '-001997-05-05T02:45:35Z', 180, -49432, 'partial', 1.3253],
    ['-1990 Nov 26', '-001990-11-09T19:21:37Z', 180, -49339, 'partial', -1.2517],
    ['-1941 May 02', '-001941-04-15T13:57:20Z', 0, -48740, 'annular-total', -0.1717],
    ['-1912 Apr 12', '-001912-03-26T02:33:41Z', 180, -48382, 'total', 0.0431],
    ['-1782 Oct 09', '-001782-09-24T12:37:27Z', 0, -46768, 'annular', -0.0506],
    ['-1773 Oct 30', '-001773-10-15T00:28:20Z', 180, -46656, 'partial', -1.3904],
    ['-1736 Oct 10', '-001736-09-25T00:40:09Z', 180, -46199, 'annular', 0.9103],
    ['-1709 May 17', '-001709-05-02T12:02:25Z', 0, -45870, 'total', -0.2214],
    ['-1699 Apr 27', '-001699-04-13T05:37:08Z', 180, -45747, 'total', -0.3386],
    ['-1644 May 18', '-001644-05-04T16:54:40Z', 0, -45066, 'annular-total', 0.2002],
    ['-1640 Aug 30', '-001640-08-16T08:24:11Z', 0, -45013, 'annular', -0.4982],
    ['-1620 Jul 20', '-001620-07-06T09:55:17Z', 0, -44767, 'total', 0.8927],
    ['-1610 Jul 30', '-001610-07-16T08:59:13Z', 0, -44643, 'partial', 1.1127]
  ])(
    'should return the ancient solar eclipse of %s in the catalogue of NASA',
    (_, iso, longitude, k, type, γ) => {
      // The reference is the "Five Millennium Catalog of Solar Eclipses" of Espenak & Meeus (NASA), whose
      // Julian calendar date is given here in the proleptic Gregorian calendar, and whose lunation number is
      // k. The observer is on the equator, on the side of the Earth that faces the Sun:
      const eclipse = getSolarEclipse(new Date(iso), { latitude: 0, longitude, elevation: 0 })

      expect(eclipse).not.toBe(false)

      if (!eclipse) {
        throw new Error('Expected a solar eclipse')
      }

      expect(eclipse.k).toBe(k)
      expect(eclipse.type).toBe(type)
      expect(Math.abs(eclipse.γ - γ)).toBeLessThan(0.003)

      // The maximum is within 10 minutes of the reference, both of them in Terrestrial Time (TT):
      expect(Math.abs(eclipse.JD - getJulianDate(new Date(iso)))).toBeLessThan(10 / 1440)
    }
  )

  it.each([
    ['3425 Jan 12', '3425-01-12T06:15:52Z', 0, 17625, 'annular', 0.7234],
    ['3648 Dec 27', '3648-12-27T13:35:41Z', 0, 20395, 'annular-total', 0.3253],
    ['3742 Dec 10', '3742-12-10T09:47:39Z', 0, 21557, 'annular', 0.2425],
    ['3973 Jul 13', '3973-07-13T18:54:49Z', 180, 24409, 'total', -0.2416],
    ['4009 Aug 04', '4009-08-04T10:00:56Z', 0, 24855, 'total', -0.3853],
    ['4712 Nov 04', '4712-11-04T19:01:26Z', 180, 33553, 'annular-total', 0.4688],
    ['4903 Feb 02', '4903-02-02T02:18:24Z', 180, 35906, 'annular', 0.601],
    ['4921 Aug 08', '4921-08-08T16:28:39Z', 0, 36135, 'total', -0.131],
    ['5576 Nov 27', '5576-11-27T12:01:28Z', 0, 44240, 'annular-total', 0.0704],
    ['5833 Feb 16', '5833-02-16T09:26:13Z', 0, 47409, 'annular', 0.4597]
  ])(
    'should return the far-future solar eclipse of %s in the catalogue of NASA',
    (_, iso, longitude, k, type, γ) => {
      // The reference is the "Catalog of Long Solar Eclipses: -3999 to 6000" of Espenak (NASA), whose lunation
      // number is k. The observer is on the equator, on the side of the Earth that faces the Sun:
      const eclipse = getSolarEclipse(new Date(iso), { latitude: 0, longitude, elevation: 0 })

      expect(eclipse).not.toBe(false)

      if (!eclipse) {
        throw new Error('Expected a solar eclipse')
      }

      expect(eclipse.k).toBe(k)
      expect(eclipse.type).toBe(type)
      expect(Math.abs(eclipse.γ - γ)).toBeLessThan(0.003)

      // The maximum is within 10 minutes of the reference, both of them in Terrestrial Time (TT):
      expect(Math.abs(eclipse.JD - getJulianDate(new Date(iso)))).toBeLessThan(10 / 1440)
    }
  )
})

/*****************************************************************************************************************/

describe('isLunarEclipse', () => {
  it('should be defined', () => {
    expect(isLunarEclipse).toBeDefined()
  })

  it('should return the lunar eclipse of 15th June 1973', () => {
    // Give me a location in Naples, Italy:
    const observer = {
      latitude: 40.8518,
      longitude: 14.2681,
      elevation: 0
    }

    const datetime = new Date('1973-06-15T20:50:41Z')

    const eclipse = isLunarEclipse(datetime, observer)

    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a lunar eclipse')
    }

    expect(eclipse.type).toBe('penumbral')
    expect(eclipse.magnitude).toBeLessThan(1)
    expect(eclipse.magnitude).toBeCloseTo(0.4625)
    expect(eclipse.γ).toBeCloseTo(-1.3216)
  })

  it('should return the lunar eclipse of 21st January 2000', () => {
    // Give me a location in New Mexico, USA:
    const observer = {
      latitude: 35.0844,
      longitude: -106.6506,
      elevation: 0
    }

    const datetime = new Date('2000-01-21T04:44:34Z')
    const eclipse = isLunarEclipse(datetime, observer)
    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.type).toBe('total')
    expect(eclipse.magnitude).toBeGreaterThan(1)
    expect(eclipse.magnitude).toBeCloseTo(1.3246)
    expect(eclipse.γ).toBeCloseTo(-0.2995)
  })

  it('should return the lunar eclipse of 7th Huly 2009', () => {
    // Give me a location in New York, USA:
    const observer = {
      latitude: 40.7128,
      longitude: -74.006,
      elevation: 0
    }

    const datetime = new Date('2009-07-07T07:22:00Z')

    const eclipse = isLunarEclipse(datetime, observer)

    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a lunar eclipse')
    }

    expect(eclipse.type).toBe('penumbral')
    expect(eclipse.magnitude).toBeLessThan(1)
    expect(eclipse.magnitude).toBeCloseTo(0.1488)
    expect(eclipse.γ).toBeCloseTo(-1.4915)
  })

  it('should return the lunar eclipse of 7th August 2017', () => {
    // Give me a location in New Dehli, India:
    const observer = {
      latitude: 28.6139,
      longitude: 77.209,
      elevation: 0
    }

    const datetime = new Date('2017-08-07T18:20:00Z')
    const eclipse = isLunarEclipse(datetime, observer)
    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.type).toBe('partial')
    expect(eclipse.magnitude).toBeLessThan(1)
    expect(eclipse.magnitude).toBeCloseTo(0.2464)
    expect(eclipse.γ).toBeCloseTo(0.8668)
  })

  it.each([
    ['2008-02-21T03:26:00Z', 'total'],
    ['2011-12-10T14:32:00Z', 'total'],
    ['2015-09-28T02:47:00Z', 'total'],
    ['2024-09-18T02:44:00Z', 'partial'],
    ['2026-03-03T11:33:00Z', 'total'],
    ['2029-12-20T22:42:00Z', 'total']
  ])('should return the lunar eclipse at its greatest eclipse at %s', (iso, type) => {
    // The Moon lies near one of the two nodes of its orbit at an eclipse, and the difference in longitude
    // between the Moon and the ascending node may fall anywhere in (-360°, 360°), e.g., -176° is 4° from
    // the descending node, and so the distance from the nearer node is resolved modulo 180°:
    const observer = {
      latitude: 0,
      longitude: 0,
      elevation: 0
    }

    const eclipse = isLunarEclipse(new Date(iso), observer)

    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a lunar eclipse')
    }

    expect(eclipse.type).toBe(type)
  })

  it.each([
    ['2023-10-28T17:00:00Z', 'partial'],
    ['2023-10-28T20:14:00Z', 'partial'],
    ['2023-10-28T23:30:00Z', 'partial']
  ])('should return the lunar eclipse in progress at %s', (iso, type) => {
    // The partial lunar eclipse of the 28th of October 2023 is at its maximum at ~20:14 UTC, and so
    // it is in progress within 3.5 hours either side of it:
    const eclipse = isLunarEclipse(new Date(iso), {
      latitude: 32.78,
      longitude: -96.8,
      elevation: 0
    })

    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a lunar eclipse')
    }

    expect(eclipse.type).toBe(type)
  })

  it.each([
    ['2023-10-14T18:00:00Z', 'the New Moon two weeks before the eclipse'],
    ['2023-10-28T16:00:00Z', 'more than 3.5 hours before the maximum'],
    ['2023-10-29T00:00:00Z', 'more than 3.5 hours after the maximum'],
    ['2023-10-29T20:00:00Z', 'the day after the eclipse']
  ])('should not return a lunar eclipse at %s, %s', iso => {
    // The Moon is within the threshold of a node for days either side of the partial lunar eclipse of
    // the 28th of October 2023, e.g., at the annular solar eclipse of the 14th of October 2023, but no
    // lunar eclipse is in progress other than within the duration of the eclipse about its maximum:
    const eclipse = isLunarEclipse(new Date(iso), {
      latitude: 32.78,
      longitude: -96.8,
      elevation: 0
    })

    expect(eclipse).toBe(false)
  })
})

/*****************************************************************************************************************/

describe('isSolarEclipse', () => {
  it('should be defined', () => {
    expect(isSolarEclipse).toBeDefined()
  })

  it('should return the solar eclipse of 11th August 1999', () => {
    const datetime = new Date('1999-08-11T11:04:00Z')

    // Give me an observer that is based in Truro, Cornwall, UK
    const eclipse = isSolarEclipse(datetime, {
      latitude: 50.2632,
      longitude: -5.051
    })
    expect(eclipse).not.toBe(false)
  })

  it('should not return a solar eclipse on 1st April 2021', () => {
    const eclipse = isSolarEclipse(datetime, { latitude, longitude })
    expect(eclipse).toBe(false)
  })

  it('should not return a solar eclipse on 14th May 2022', () => {
    const eclipse = isSolarEclipse(datetime, { latitude, longitude })
    expect(eclipse).toBe(false)
  })

  it.each([
    ['2006-09-22T11:41:00Z', 0, 0, 'annular'],
    ['2010-07-11T19:34:00Z', -27.1127, -109.3497, 'total'],
    ['2025-03-29T10:49:00Z', 0, 0, 'partial'],
    ['2028-07-22T02:57:00Z', -33.8688, 151.2093, 'total']
  ])(
    'should return the solar eclipse at its greatest eclipse at %s',
    (iso, latitude, longitude, type) => {
      // The Moon lies near one of the two nodes of its orbit at an eclipse, and the difference in longitude
      // between the Moon and the ascending node may fall anywhere in (-360°, 360°), e.g., -176° is 4° from
      // the descending node, and so the distance from the nearer node is resolved modulo 180°:
      const eclipse = isSolarEclipse(new Date(iso), { latitude, longitude, elevation: 0 })

      expect(eclipse).not.toBe(false)

      if (!eclipse) {
        throw new Error('Expected a solar eclipse')
      }

      expect(eclipse.type).toBe(type)
    }
  )

  it.each([
    ['2024-04-08T15:30:00Z', 'total'],
    ['2024-04-08T18:17:00Z', 'total'],
    ['2024-04-08T21:00:00Z', 'total']
  ])('should return the solar eclipse in progress at %s', (iso, type) => {
    // The total solar eclipse of the 8th of April 2024 is at its maximum at ~18:17 UTC, and so it is
    // in progress within 3 hours either side of it:
    const eclipse = isSolarEclipse(new Date(iso), {
      latitude: 32.78,
      longitude: -96.8,
      elevation: 0
    })

    expect(eclipse).not.toBe(false)

    if (!eclipse) {
      throw new Error('Expected a solar eclipse')
    }

    expect(eclipse.type).toBe(type)
  })

  it.each([
    ['2024-03-25T07:12:00Z', 'the Full Moon two weeks before the eclipse'],
    ['2024-04-08T12:00:00Z', 'more than 3 hours before the maximum'],
    ['2024-04-08T22:00:00Z', 'more than 3 hours after the maximum'],
    ['2024-04-09T18:00:00Z', 'the day after the eclipse']
  ])('should not return a solar eclipse at %s, %s', iso => {
    // The Moon is within the threshold of a node for days either side of the total solar eclipse of
    // the 8th of April 2024, e.g., at the penumbral lunar eclipse of the 25th of March 2024, but no
    // solar eclipse is in progress other than within the duration of the eclipse about its maximum:
    const eclipse = isSolarEclipse(new Date(iso), {
      latitude: 32.78,
      longitude: -96.8,
      elevation: 0
    })

    expect(eclipse).toBe(false)
  })
})

/*****************************************************************************************************************/

describe('getSolarSarosNumber', () => {
  it('should be defined', () => {
    expect(getSolarSarosNumber).toBeDefined()
  })

  // The expected Saros numbers are those of the NASA Five Millennium Catalog of Solar Eclipses:
  it.each([
    {
      iso: '1901-05-18T05:33:00Z',
      saros: 136
    },
    {
      iso: '1973-06-30T11:38:00Z',
      saros: 136
    },
    {
      iso: '1991-07-11T19:06:00Z',
      saros: 136
    },
    {
      iso: '1999-08-11T11:03:00Z',
      saros: 145
    },
    {
      iso: '2003-11-23T22:49:00Z',
      saros: 152
    },
    {
      iso: '2009-07-22T02:35:00Z',
      saros: 136
    },
    {
      iso: '2010-01-15T07:06:00Z',
      saros: 141
    },
    {
      iso: '2012-05-20T23:53:00Z',
      saros: 128
    },
    {
      iso: '2017-08-21T18:25:00Z',
      saros: 145
    },
    {
      iso: '2020-06-21T06:40:00Z',
      saros: 137
    },
    {
      iso: '2021-12-04T07:33:00Z',
      saros: 152
    },
    {
      iso: '2023-10-14T17:59:00Z',
      saros: 134
    },
    {
      iso: '2024-04-08T18:17:00Z',
      saros: 139
    },
    {
      iso: '2024-10-02T18:45:00Z',
      saros: 144
    },
    {
      iso: '2025-03-29T10:47:00Z',
      saros: 149
    },
    {
      iso: '2026-08-12T17:46:00Z',
      saros: 126
    },
    {
      iso: '2027-08-02T10:07:00Z',
      saros: 136
    }
  ])('should return the Saros number $saros of the solar eclipse at $iso', ({ iso, saros }) => {
    expect(getSolarSarosNumber(new Date(iso))).toBe(saros)
  })

  it.each([
    {
      iso: '1801-03-14T15:45:00Z',
      saros: 107
    },
    {
      iso: '1801-04-13T04:08:00Z',
      saros: 145
    },
    {
      iso: '1902-04-08T14:05:00Z',
      saros: 108
    },
    {
      iso: '1902-05-07T22:34:00Z',
      saros: 146
    },
    {
      iso: '1906-07-21T13:14:00Z',
      saros: 115
    },
    {
      iso: '1906-08-20T01:12:00Z',
      saros: 153
    },
    {
      iso: '1964-06-10T04:34:00Z',
      saros: 117
    },
    {
      iso: '1964-07-09T11:17:00Z',
      saros: 155
    },
    {
      iso: '1971-07-22T09:31:00Z',
      saros: 116
    },
    {
      iso: '1971-08-20T22:39:00Z',
      saros: 154
    },
    {
      iso: '2000-07-01T19:32:00Z',
      saros: 117
    },
    {
      iso: '2000-07-31T02:13:00Z',
      saros: 155
    },
    {
      iso: '2011-06-01T21:16:00Z',
      saros: 118
    },
    {
      iso: '2011-07-01T08:38:00Z',
      saros: 156
    },
    {
      iso: '2018-07-13T03:01:00Z',
      saros: 117
    },
    {
      iso: '2018-08-11T09:46:00Z',
      saros: 155
    },
    {
      iso: '2901-02-10T10:54:00Z',
      saros: 145
    },
    {
      iso: '2901-03-11T22:22:00Z',
      saros: 183
    }
  ])(
    'should return the Saros number $saros of the solar eclipse at $iso, one of two in its eclipse season',
    ({ iso, saros }) => {
      // Two solar eclipses one lunation apart may share an eclipse season, e.g., the 1st and the 31st of
      // July 2000, and the Saros number of the later is 38 more than that of the earlier:
      expect(getSolarSarosNumber(new Date(iso))).toBe(saros)
    }
  )

  it.each([
    {
      iso: '-001999-05-26T03:14:00Z',
      saros: 5
    },
    {
      iso: '-000599-03-11T03:12:00Z',
      saros: 49
    },
    {
      iso: '-000597-01-19T01:21:00Z',
      saros: 31
    },
    {
      iso: '-000597-02-17T12:17:00Z',
      saros: 69
    },
    {
      iso: '0001-06-08T06:44:00Z',
      saros: 66
    },
    {
      iso: '0007-02-04T13:24:00Z',
      saros: 50
    },
    {
      iso: '0007-03-05T22:28:00Z',
      saros: 88
    }
  ])(
    'should return the Saros number $saros of the ancient solar eclipse at $iso',
    ({ iso, saros }) => {
      // N.B. The dates are given in the proleptic Gregorian calendar, where the catalogue gives them in the
      // Julian calendar, e.g., the 10th of June 1 AD is the 8th of June 1 AD:
      expect(getSolarSarosNumber(new Date(iso))).toBe(saros)
    }
  )

  it.each([
    {
      iso: '2024-03-12T00:00:00Z',
      saros: 139
    },
    {
      iso: '2024-04-01T00:00:00Z',
      saros: 139
    },
    {
      iso: '2024-04-15T00:00:00Z',
      saros: 139
    },
    {
      iso: '2024-04-28T00:00:00Z',
      saros: 139
    },
    {
      iso: '2011-06-10T00:00:00Z',
      saros: 118
    },
    {
      iso: '2011-06-25T00:00:00Z',
      saros: 156
    }
  ])('should return the Saros number $saros of the solar eclipse near $iso', ({ iso, saros }) => {
    // The New Moons a lunation either side of the 8th of April 2024 are not eclipses, and so they do not
    // displace its Saros number, while a date between the two eclipses of the 1st of June and the 1st of
    // July 2011 takes the Saros number of the nearer:
    expect(getSolarSarosNumber(new Date(iso))).toBe(saros)
  })
})

/*****************************************************************************************************************/

describe('getLunarSarosNumber', () => {
  it('should be defined', () => {
    expect(getLunarSarosNumber).toBeDefined()
  })

  // The expected Saros numbers are those of the NASA Five Millennium Catalog of Lunar Eclipses:
  it.each([
    {
      iso: '1801-03-30T05:24:00Z',
      saros: 119
    },
    {
      iso: '1982-07-06T07:31:00Z',
      saros: 129
    },
    {
      iso: '2000-01-21T04:43:00Z',
      saros: 124
    },
    {
      iso: '2000-07-16T13:55:00Z',
      saros: 129
    },
    {
      iso: '2015-09-28T02:47:00Z',
      saros: 137
    },
    {
      iso: '2017-08-07T18:20:00Z',
      saros: 119
    },
    {
      iso: '2018-01-31T13:30:00Z',
      saros: 124
    },
    {
      iso: '2018-07-27T20:22:00Z',
      saros: 129
    },
    {
      iso: '2019-01-21T05:12:00Z',
      saros: 134
    },
    {
      iso: '2021-05-26T11:19:00Z',
      saros: 121
    },
    {
      iso: '2021-11-19T09:03:00Z',
      saros: 126
    },
    {
      iso: '2022-05-16T04:11:00Z',
      saros: 131
    },
    {
      iso: '2022-11-08T10:59:00Z',
      saros: 136
    },
    {
      iso: '2023-10-28T20:14:00Z',
      saros: 146
    },
    {
      iso: '2024-03-25T07:13:00Z',
      saros: 113
    },
    {
      iso: '2024-09-18T02:44:00Z',
      saros: 118
    },
    {
      iso: '2025-03-14T06:59:00Z',
      saros: 123
    },
    {
      iso: '2025-09-07T18:12:00Z',
      saros: 128
    },
    {
      iso: '2026-03-03T11:34:00Z',
      saros: 133
    },
    {
      iso: '2901-02-24T13:07:00Z',
      saros: 157
    }
  ])('should return the Saros number $saros of the lunar eclipse at $iso', ({ iso, saros }) => {
    expect(getLunarSarosNumber(new Date(iso))).toBe(saros)
  })

  it.each([
    {
      iso: '1803-02-06T17:10:00Z',
      saros: 101
    },
    {
      iso: '1803-03-08T11:17:00Z',
      saros: 139
    },
    {
      iso: '1904-03-02T03:02:00Z',
      saros: 102
    },
    {
      iso: '1904-03-31T12:32:00Z',
      saros: 140
    },
    {
      iso: '1908-06-14T14:06:00Z',
      saros: 109
    },
    {
      iso: '1908-07-13T21:33:00Z',
      saros: 147
    },
    {
      iso: '1915-01-31T04:57:00Z',
      saros: 103
    },
    {
      iso: '1915-03-01T18:19:00Z',
      saros: 141
    },
    {
      iso: '1915-07-26T12:24:00Z',
      saros: 108
    },
    {
      iso: '1915-08-24T21:27:00Z',
      saros: 146
    },
    {
      iso: '1973-06-15T20:50:00Z',
      saros: 110
    },
    {
      iso: '1973-07-15T11:38:00Z',
      saros: 148
    },
    {
      iso: '2002-05-26T12:03:00Z',
      saros: 111
    },
    {
      iso: '2002-06-24T21:27:00Z',
      saros: 149
    },
    {
      iso: '2009-07-07T09:38:00Z',
      saros: 110
    },
    {
      iso: '2009-08-06T00:39:00Z',
      saros: 148
    },
    {
      iso: '2013-04-25T20:07:00Z',
      saros: 112
    },
    {
      iso: '2013-05-25T04:10:00Z',
      saros: 150
    },
    {
      iso: '2020-06-05T19:25:00Z',
      saros: 111
    },
    {
      iso: '2020-07-05T04:30:00Z',
      saros: 149
    },
    {
      iso: '2027-08-17T07:14:00Z',
      saros: 148
    },
    {
      iso: '2903-01-04T23:07:00Z',
      saros: 139
    },
    {
      iso: '2903-02-03T09:41:00Z',
      saros: 177
    }
  ])(
    'should return the Saros number $saros of the lunar eclipse at $iso, one of two in its eclipse season',
    ({ iso, saros }) => {
      // Two lunar eclipses one lunation apart may share an eclipse season, e.g., the 5th of June and the
      // 5th of July 2020, and the Saros number of the later is 38 more than that of the earlier:
      expect(getLunarSarosNumber(new Date(iso))).toBe(saros)
    }
  )

  it.each([
    {
      iso: '-001999-06-09T14:13:00Z',
      saros: 17
    },
    {
      iso: '-000599-02-24T12:20:00Z',
      saros: 23
    },
    {
      iso: '-000599-03-25T20:10:00Z',
      saros: 61
    },
    {
      iso: '-000599-08-19T22:12:00Z',
      saros: 28
    },
    {
      iso: '0001-06-22T12:08:00Z',
      saros: 78
    },
    {
      iso: '0001-11-17T19:31:00Z',
      saros: 45
    },
    {
      iso: '0001-12-17T08:21:00Z',
      saros: 83
    },
    {
      iso: '1007-11-03T19:31:00Z',
      saros: 81
    },
    {
      iso: '1007-12-03T06:04:00Z',
      saros: 119
    },
    {
      iso: '1014-06-21T16:55:00Z',
      saros: 75
    },
    {
      iso: '1014-07-20T23:45:00Z',
      saros: 113
    },
    {
      iso: '1022-07-22T06:55:00Z',
      saros: 84
    },
    {
      iso: '1022-08-20T14:51:00Z',
      saros: 122
    }
  ])(
    'should return the Saros number $saros of the ancient lunar eclipse at $iso',
    ({ iso, saros }) => {
      // N.B. The dates are given in the proleptic Gregorian calendar, where the catalogue gives them in the
      // Julian calendar, e.g., the 24th of June 1 AD is the 22nd of June 1 AD:
      expect(getLunarSarosNumber(new Date(iso))).toBe(saros)
    }
  )

  it.each([
    {
      iso: '2022-10-12T00:00:00Z',
      saros: 136
    },
    {
      iso: '2022-11-01T00:00:00Z',
      saros: 136
    },
    {
      iso: '2022-11-15T00:00:00Z',
      saros: 136
    },
    {
      iso: '2022-12-05T00:00:00Z',
      saros: 136
    },
    {
      iso: '2020-06-15T00:00:00Z',
      saros: 111
    },
    {
      iso: '2020-06-25T00:00:00Z',
      saros: 149
    }
  ])('should return the Saros number $saros of the lunar eclipse near $iso', ({ iso, saros }) => {
    // The Full Moons a lunation either side of the 8th of November 2022 are not eclipses, and so they do
    // not displace its Saros number, while a date between the two eclipses of the 5th of June and the 5th
    // of July 2020 takes the Saros number of the nearer:
    expect(getLunarSarosNumber(new Date(iso))).toBe(saros)
  })
})

/*****************************************************************************************************************/
