/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/conjunction
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { describe, expect, it } from 'vitest'

/*****************************************************************************************************************/

import {
  convertEclipticToEquatorial,
  convertEquatorialToHorizontal,
  findConjunction,
  findConjunctions,
  findPlanetaryConjunction,
  findPlanetaryConjunctions,
  getCorrectionToEquatorialForPrecessionOfEquinoxes,
  getLunarEquatorialCoordinate,
  getMidpointEquatorialCoordinate,
  getPlanetaryGeocentricEclipticCoordinate,
  isConjunction,
  isPlanetaryConjunction,
  jupiter,
  type Planet,
  saturn,
  venus
} from '../src'

/*****************************************************************************************************************/

// We are specifically testing for conjunctions between Jupiter and Venus:
const planets = [jupiter, venus] as [Planet, Planet]

// For testing we will fix the latitude to be Manua Kea, Hawaii, US
const latitude = 19.820611

// For testing we will fix the longitude to be Manua Kea, Hawaii, US:
const longitude = -155.468094

/*****************************************************************************************************************/

// For testing we will fix a pair of targets that are less than three degrees from one another, and
// which are therefore in conjunction whatever the datetime:
const conjunct = [
  {
    name: 'Jupiter',
    alt: 64.0599911587097,
    az: 130.91766651820868,
    ra: 8.420871680780856,
    dec: 2.0277241328636877
  },
  {
    name: 'Venus',
    alt: 65.63530627727039,
    az: 136.9150698751929,
    ra: 5.47961736055115,
    dec: 1.4571416216749102
  }
] as Parameters<typeof findConjunction>[1]

/*****************************************************************************************************************/

// For testing we will fix a pair of targets that are far more than three degrees from one another,
// and which are therefore never in conjunction whatever the datetime:
const apart = [
  {
    name: 'Jupiter',
    alt: 64.0599911587097,
    az: 130.91766651820868,
    ra: 8.420871680780856,
    dec: 2.0277241328636877
  },
  {
    name: 'Saturn',
    alt: 30,
    az: 250,
    ra: 325,
    dec: -15
  }
] as Parameters<typeof findConjunction>[1]

/*****************************************************************************************************************/

describe('getMidpointEquatorialCoordinate', () => {
  it('should be defined', () => {
    expect(getMidpointEquatorialCoordinate).toBeDefined()
  })

  it('should return the midpoint of two equatorial coordinates', () => {
    const { ra, dec } = getMidpointEquatorialCoordinate({ ra: 179, dec: -20 }, { ra: 181, dec: 20 })

    expect(ra).toBeCloseTo(180, 9)
    expect(dec).toBeCloseTo(0, 9)
  })

  it('should return the midpoint of two equatorial coordinates either side of 0h', () => {
    // The midpoint of 359° and 3° is 1°, and not the arithmetic mean of 181°:
    const { ra, dec } = getMidpointEquatorialCoordinate({ ra: 359, dec: 0 }, { ra: 3, dec: 0 })

    expect(ra).toBeCloseTo(1, 9)
    expect(dec).toBeCloseTo(0, 9)
  })

  it('should return the midpoint of two equatorial coordinates close to the pole', () => {
    const { ra, dec } = getMidpointEquatorialCoordinate({ ra: 0, dec: 89 }, { ra: 180, dec: 89 })

    expect(ra).toBeCloseTo(90, 9)
    expect(dec).toBeCloseTo(90, 9)
  })

  it('should be commutative in the order of the two equatorial coordinates', () => {
    const A = { ra: 359.2, dec: -1.4 }
    const B = { ra: 0.8, dec: -1.7 }

    expect(getMidpointEquatorialCoordinate(A, B)).toEqual(getMidpointEquatorialCoordinate(B, A))
  })

  it.each([
    {
      name: 'two targets either side of the vernal equinox on the equator',
      A: { ra: 359, dec: 0 },
      B: { ra: 1, dec: 0 }
    },
    {
      name: 'two targets either side of the vernal equinox north of the equator',
      A: { ra: 359.5, dec: 45 },
      B: { ra: 0.5, dec: 45 }
    },
    {
      name: 'two targets either side of the vernal equinox south of the equator',
      A: { ra: 358, dec: -30 },
      B: { ra: 2, dec: -30 }
    }
  ])('should return a right ascension within [0°, 360°) for $name', ({ A, B }) => {
    const { ra } = getMidpointEquatorialCoordinate(A, B)

    expect(ra).toBeGreaterThanOrEqual(0)
    expect(ra).toBeLessThan(360)
  })
})

/*****************************************************************************************************************/

describe('isPlanetaryConjunction(datetime)', () => {
  it('should be defined', () => {
    expect(isPlanetaryConjunction).toBeDefined()
  })

  it('should return true when we know we do have a conjunction between Jupiter and Venus', () => {
    // We are specifically testing for a conjunction between Jupiter and Venus
    // on the 2nd of March 2023 at 10:00 UTC (Coordinated Universal Time).
    const datetime = new Date('2023-03-02T23:00:00Z')

    const conjunction = isPlanetaryConjunction(datetime, { latitude, longitude }, planets)

    expect(conjunction).toBeDefined()
    expect(conjunction).not.toBe(false)

    if (conjunction) {
      expect(conjunction.angularSeparation).toBeLessThan(3)
      expect(conjunction.ra).toBeGreaterThan(0)
      expect(conjunction.dec).toBeGreaterThan(0)
    } else {
      throw new Error('Conjunction is not defined')
    }
  })

  it('should return false when we know we do not have a conjunction between Jupiter and Venus', () => {
    // We are specifically testing for a conjunction between Jupiter and Venus
    // on the 2nd of March 2023 at 10:00 UTC (Coordinated Universal Time).
    const datetime = new Date('2023-07-02T10:00:00Z')

    const conjunction = isPlanetaryConjunction(datetime, { latitude, longitude }, planets)
    expect(conjunction).toBe(false)
  })

  it('should return a midpoint on the same side of the sky when the targets straddle 0h', () => {
    // On the 2nd of May 2022 Venus and Jupiter are either side of the vernal equinox at 0h,
    // e.g., Venus is at a right ascension of ~0.5° and Jupiter is at ~358.9°:
    const datetime = new Date('2022-05-02T16:00:00Z')

    const conjunction = isPlanetaryConjunction(datetime, { latitude, longitude }, planets)

    expect(conjunction).not.toBe(false)

    if (!conjunction) {
      throw new Error('Conjunction is not defined')
    }

    // The midpoint must lie between the two targets, and not on the opposite side of the sky:
    expect(conjunction.ra).toBeCloseTo(359.7017, 3)
    expect(conjunction.dec).toBeCloseTo(-1.467313, 4)
  })
})

/*****************************************************************************************************************/

describe('isConjunction()', () => {
  it('should be defined', () => {
    expect(isConjunction).toBeDefined()
  })

  it('should return the next conjunction between Jupiter and Venus', () => {
    // We are specifically testing for a conjunction between Jupiter and Venus
    // from the 1st of January 2023 at 10:00 UTC (Coordinated Universal Time).
    const datetime = new Date('2023-01-01T10:00:00Z')

    const jupiter = {
      name: 'Jupiter',
      alt: 64.0599911587097,
      az: 130.91766651820868,
      ra: 8.420871680780856,
      dec: 2.0277241328636877
    }

    const venus = {
      name: 'Venus',
      alt: 65.63530627727039,
      az: 136.9150698751929,
      ra: 5.47961736055115,
      dec: 1.4571416216749102
    }

    const conjunction = isConjunction(datetime, [jupiter, venus])

    expect(conjunction).toBeDefined()
    expect(conjunction).not.toBe(false)

    if (conjunction) {
      expect(conjunction.angularSeparation).toBeLessThan(3)
      expect(conjunction.ra).toBeGreaterThan(0)
      expect(conjunction.dec).toBeGreaterThan(0)
    } else {
      throw new Error('Conjunction is not defined')
    }
  })

  it('should return true when we have a conjunction between Jupiter and the Moon', () => {
    // We are specifically testing for a conjunction between Jupiter and the Moon
    // on the 27th of August 2024 at 12:45 UTC (Coordinated Universal Time).
    const datetime = new Date('2024-08-27T12:45:00Z')

    const { β, λ } = getPlanetaryGeocentricEclipticCoordinate(datetime, jupiter)

    const { ra, dec } = convertEclipticToEquatorial(datetime, { λ, β })

    const planet = {
      name: 'Jupiter',
      ra,
      dec,
      ...convertEquatorialToHorizontal(datetime, { latitude, longitude }, { ra, dec })
    }

    const lunar = getLunarEquatorialCoordinate(datetime)

    const moon = {
      name: 'Moon',
      ra: lunar.ra,
      dec: lunar.dec,
      ...convertEquatorialToHorizontal(datetime, { latitude, longitude }, lunar)
    }

    const conjunction = isConjunction(datetime, [planet, moon], {
      angularSeparationThreshold: 6
    })

    expect(conjunction).toBeDefined()
    expect(conjunction).not.toBe(false)

    if (conjunction) {
      expect(conjunction.angularSeparation).toBeLessThan(6)
      expect(conjunction.ra).toBeGreaterThan(0)
      expect(conjunction.dec).toBeGreaterThan(0)
    } else {
      throw new Error('Conjunction is not defined')
    }
  })

  it('should return the midpoint of two targets either side of 0h right ascension', () => {
    const datetime = new Date('2021-05-14T00:00:00Z')

    const conjunction = isConjunction(datetime, [
      { name: 'A', alt: 45, az: 180, ra: 359, dec: 0 },
      { name: 'B', alt: 45, az: 182, ra: 3, dec: 0 }
    ])

    expect(conjunction).not.toBe(false)

    if (!conjunction) {
      throw new Error('Conjunction is not defined')
    }

    // The midpoint of 359° and 3° is 1°, and not the arithmetic mean of 181°:
    expect(conjunction.ra).toBeCloseTo(1, 9)
    expect(conjunction.dec).toBeCloseTo(0, 9)
  })

  it('should return the midpoint of two targets which do not straddle 0h right ascension', () => {
    const datetime = new Date('2021-05-14T00:00:00Z')

    const conjunction = isConjunction(datetime, [
      { name: 'A', alt: 45, az: 180, ra: 179, dec: -20 },
      { name: 'B', alt: 45, az: 182, ra: 181, dec: 20 }
    ])

    expect(conjunction).not.toBe(false)

    if (!conjunction) {
      throw new Error('Conjunction is not defined')
    }

    expect(conjunction.ra).toBeCloseTo(180, 9)
    expect(conjunction.dec).toBeCloseTo(0, 9)
  })
})

/*****************************************************************************************************************/

describe('findPlanetaryConjunction()', () => {
  it('should be defined', () => {
    expect(findPlanetaryConjunction).toBeDefined()
  })

  it('should return the next conjunction between Jupiter and Venus', () => {
    // We are specifically testing for a conjunction between Jupiter and Venus
    // from the 1st of January 2023 at 10:00 UTC (Coordinated Universal Time).
    const datetime = new Date('2023-01-01T10:00:00Z')

    // Searching for the next conjunction between Jupiter and Venus within a year
    // of the given datetime.
    const conjunction = findPlanetaryConjunction(
      {
        from: datetime,
        to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24 * 365)
      },
      { latitude, longitude },
      planets
    )

    expect(conjunction).toBeDefined()
    expect(conjunction).not.toBe(false)

    if (conjunction) {
      expect(conjunction.datetime).toMatchObject(new Date('2023-02-27T04:40:00Z'))
      expect(conjunction.angularSeparation).toBeLessThan(3)
      expect(conjunction.ra).toBeGreaterThan(0)
      expect(conjunction.dec).toBeGreaterThan(0)
    } else {
      throw new Error('Conjunction is not defined')
    }
  })

  it('should return the next conjunction between Saturn and Venus', () => {
    // We are specifically testing for a conjunction between Saturn and Venus
    // from the 1st of January 2023 at 10:00 UTC (Coordinated Universal Time).
    const datetime = new Date('2023-01-01T10:00:00Z')

    // Searching for the next conjunction between Saturn and Venus within a year
    // of the given datetime.
    const conjunction = findPlanetaryConjunction(
      {
        from: datetime,
        to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24 * 365)
      },
      { latitude, longitude },
      [saturn, venus]
    )

    expect(conjunction).toBeDefined()
    expect(conjunction).not.toBe(false)

    if (conjunction) {
      expect(conjunction.datetime).toMatchObject(new Date('2023-01-20T19:00:00.000Z'))
      expect(conjunction.angularSeparation).toBeLessThan(3)
      expect(conjunction.ra).toBeGreaterThan(0)
      expect(conjunction.dec).toBeLessThan(0)
    } else {
      throw new Error('Conjunction is not defined')
    }
  })

  it('should throw for a step of zero minutes', () => {
    // There is no conjunction between Jupiter and Venus over this interval, such that a step of
    // zero would never advance through it:
    const datetime = new Date('2023-01-01T10:00:00Z')

    for (const stepMinutes of [0, -0]) {
      expect(() =>
        findPlanetaryConjunction(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          planets,
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for a step of less than zero minutes', () => {
    const datetime = new Date('2023-01-01T10:00:00Z')

    for (const stepMinutes of [-0.001, -1, -20, -1440, -Number.MAX_VALUE]) {
      expect(() =>
        findPlanetaryConjunction(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          planets,
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for a step that is not finite', () => {
    const datetime = new Date('2023-01-01T10:00:00Z')

    for (const stepMinutes of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() =>
        findPlanetaryConjunction(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          planets,
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for an invalid step where the interval starts at a conjunction', () => {
    // Jupiter and Venus are in conjunction at the very start of this interval:
    const datetime = new Date('2023-02-27T04:40:00Z')

    for (const stepMinutes of [0, -20, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() =>
        findPlanetaryConjunction(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          planets,
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for an invalid step where the interval ends before it starts', () => {
    const datetime = new Date('2023-01-01T10:00:00Z')

    for (const stepMinutes of [0, -20, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() =>
        findPlanetaryConjunction(
          { from: datetime, to: new Date(datetime.getTime() - 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          planets,
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw an Error for an invalid step without mutating the interval', () => {
    const interval = {
      from: new Date('2023-01-01T10:00:00Z'),
      to: new Date('2023-01-02T10:00:00Z')
    }

    expect(() =>
      findPlanetaryConjunction(interval, { latitude, longitude }, planets, { stepMinutes: 0 })
    ).toThrow(Error)

    expect(interval.from).toEqual(new Date('2023-01-01T10:00:00Z'))

    expect(interval.to).toEqual(new Date('2023-01-02T10:00:00Z'))
  })

  it('should fall back to the default step when the step is not specified', () => {
    const interval = {
      from: new Date('2023-02-26T22:00:00Z'),
      to: new Date('2023-02-28T00:00:00Z')
    }

    const expected = findPlanetaryConjunction(interval, { latitude, longitude }, planets, {
      stepMinutes: 20
    })

    expect(expected).toMatchObject({ datetime: new Date('2023-02-27T04:40:00Z') })

    expect(findPlanetaryConjunction(interval, { latitude, longitude }, planets)).toEqual(expected)

    expect(findPlanetaryConjunction(interval, { latitude, longitude }, planets, {})).toEqual(
      expected
    )

    expect(
      findPlanetaryConjunction(interval, { latitude, longitude }, planets, {
        stepMinutes: undefined
      })
    ).toEqual(expected)
  })

  it('should resolve the conjunction on a multiple of the step for a step greater than zero', () => {
    const interval = {
      from: new Date('2023-02-26T22:00:00Z'),
      to: new Date('2023-02-28T00:00:00Z')
    }

    // Each step is a multiple of the one before it, such that a coarser step can not resolve the
    // conjunction any earlier than a finer one:
    let earliest = interval.from.getTime()

    for (const stepMinutes of [0.5, 10, 20, 60]) {
      const conjunction = findPlanetaryConjunction(interval, { latitude, longitude }, planets, {
        stepMinutes
      })

      if (!conjunction) {
        throw new Error('Conjunction is not defined')
      }

      const elapsed = conjunction.datetime.getTime() - interval.from.getTime()

      expect(elapsed % (stepMinutes * 60000)).toBe(0)

      expect(conjunction.datetime.getTime()).toBeGreaterThanOrEqual(earliest)

      expect(conjunction.datetime.getTime()).toBeLessThanOrEqual(interval.to.getTime())

      expect(conjunction.angularSeparation).toBeLessThan(3)

      earliest = conjunction.datetime.getTime()
    }
  })

  it('should only test the start of the interval for a step longer than the interval', () => {
    for (const stepMinutes of [1441, 2880, Number.MAX_SAFE_INTEGER]) {
      // Jupiter and Venus are not in conjunction at the start of this interval:
      const datetime = new Date('2023-02-26T22:00:00Z')

      expect(
        findPlanetaryConjunction(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          planets,
          { stepMinutes }
        )
      ).toBe(false)

      // Jupiter and Venus are in conjunction at the start of this interval:
      const start = new Date('2023-02-27T04:40:00Z')

      const conjunction = findPlanetaryConjunction(
        { from: start, to: new Date(start.getTime() + 1000 * 60 * 60 * 24) },
        { latitude, longitude },
        planets,
        { stepMinutes }
      )

      expect(conjunction).toMatchObject({ datetime: start })
    }
  })

  it.each([
    {
      name: 'an hour with Jupiter and Venus just over three degrees apart',
      from: '2023-02-26T22:00:00Z',
      to: '2023-02-26T23:00:00Z'
    },
    {
      name: 'an hour with Jupiter and Venus apart',
      from: '2023-01-01T10:00:00Z',
      to: '2023-01-01T11:00:00Z'
    }
  ])(
    'should return false, as isPlanetaryConjunction and findConjunction do, for $name',
    ({ from, to }) => {
      expect(
        findPlanetaryConjunction(
          { from: new Date(from), to: new Date(to) },
          { latitude, longitude },
          planets
        )
      ).toBe(false)
    }
  )
})

/*****************************************************************************************************************/

describe('findConjunction()', () => {
  it('should be defined', () => {
    expect(findConjunction).toBeDefined()
  })

  it('should return the next conjunction between Jupiter and Venus', () => {
    // We are specifically testing for a conjunction between Jupiter and Venus
    // from the 1st of January 2023 at 10:00 UTC (Coordinated Universal Time).
    const datetime = new Date('2023-01-01T10:00:00Z')

    const jupiter = {
      name: 'Jupiter',
      alt: 64.0599911587097,
      az: 130.91766651820868,
      ra: 8.420871680780856,
      dec: 2.0277241328636877
    }

    const venus = {
      name: 'Venus',
      alt: 65.63530627727039,
      az: 136.9150698751929,
      ra: 5.47961736055115,
      dec: 1.4571416216749102
    }

    // Searching for the next conjunction between Jupiter and Venus within a year
    // of the given datetime.
    const conjunction = findConjunction(
      {
        from: datetime,
        to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24 * 365)
      },
      [jupiter, venus]
    )

    expect(conjunction).toBeDefined()
    expect(conjunction).not.toBe(false)

    if (conjunction) {
      expect(conjunction.datetime).toMatchObject(new Date('2023-01-01T10:00:00.000Z'))
      expect(conjunction.angularSeparation).toBeLessThan(3)
      expect(conjunction.ra).toBeGreaterThan(0)
      expect(conjunction.dec).toBeGreaterThan(0)
    } else {
      throw new Error('Conjunction is not defined')
    }
  })

  it('should throw for a step of zero minutes', () => {
    // The targets are never in conjunction, such that a step of zero would never advance through
    // the interval:
    const datetime = new Date('2023-01-01T10:00:00Z')

    for (const stepMinutes of [0, -0]) {
      expect(() =>
        findConjunction(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          apart,
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for a step of less than zero minutes', () => {
    const datetime = new Date('2023-01-01T10:00:00Z')

    for (const stepMinutes of [-0.001, -1, -20, -1440, -Number.MAX_VALUE]) {
      expect(() =>
        findConjunction(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          apart,
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for a step that is not finite', () => {
    const datetime = new Date('2023-01-01T10:00:00Z')

    for (const stepMinutes of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() =>
        findConjunction(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          apart,
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for an invalid step where the interval starts at a conjunction', () => {
    const datetime = new Date('2023-01-01T10:00:00Z')

    for (const stepMinutes of [0, -20, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() =>
        findConjunction(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          conjunct,
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for an invalid step where the interval ends before it starts', () => {
    const datetime = new Date('2023-01-01T10:00:00Z')

    for (const stepMinutes of [0, -20, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() =>
        findConjunction(
          { from: datetime, to: new Date(datetime.getTime() - 1000 * 60 * 60 * 24) },
          apart,
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw an Error for an invalid step without mutating the interval', () => {
    const interval = {
      from: new Date('2023-01-01T10:00:00Z'),
      to: new Date('2023-01-02T10:00:00Z')
    }

    expect(() => findConjunction(interval, apart, { stepMinutes: 0 })).toThrow(Error)

    expect(interval.from).toEqual(new Date('2023-01-01T10:00:00Z'))

    expect(interval.to).toEqual(new Date('2023-01-02T10:00:00Z'))
  })

  it('should fall back to the default step when the step is not specified', () => {
    const interval = {
      from: new Date('2023-01-01T10:00:00Z'),
      to: new Date('2023-01-02T10:00:00Z')
    }

    const expected = findConjunction(interval, conjunct, { stepMinutes: 20 })

    expect(expected).not.toBe(false)

    expect(findConjunction(interval, conjunct)).toEqual(expected)

    expect(findConjunction(interval, conjunct, {})).toEqual(expected)

    expect(findConjunction(interval, conjunct, { stepMinutes: undefined })).toEqual(expected)

    expect(findConjunction(interval, apart)).toBe(false)

    expect(findConjunction(interval, apart, {})).toBe(false)

    expect(findConjunction(interval, apart, { stepMinutes: undefined })).toBe(false)
  })

  it('should resolve the conjunction at the start of the interval for a step greater than zero', () => {
    const interval = {
      from: new Date('2023-01-01T10:00:00Z'),
      to: new Date('2023-01-02T10:00:00Z')
    }

    for (const stepMinutes of [0.5, 10, 20, 60, 1440, 2880, Number.MAX_SAFE_INTEGER]) {
      const conjunction = findConjunction(interval, conjunct, { stepMinutes })

      if (!conjunction) {
        throw new Error('Conjunction is not defined')
      }

      expect(conjunction.datetime).toEqual(interval.from)

      expect(conjunction.targets).toEqual(conjunct)

      expect(conjunction.angularSeparation).toBeLessThan(3)
    }
  })

  it('should resolve no conjunction across the whole interval for a step greater than zero', () => {
    const interval = {
      from: new Date('2023-01-01T10:00:00Z'),
      to: new Date('2023-01-02T10:00:00Z')
    }

    for (const stepMinutes of [0.5, 10, 20, 60, 1440, 2880, Number.MAX_SAFE_INTEGER]) {
      expect(findConjunction(interval, apart, { stepMinutes })).toBe(false)
    }
  })
})

/*****************************************************************************************************************/

describe('findPlanetaryConjunctions()', () => {
  it('should be defined', () => {
    expect(findPlanetaryConjunctions).toBeDefined()
  })

  it('should return the next conjunction between Venus and Saturn, and Venus & Jupiter', () => {
    // We are specifically testing for a conjunction between Jupiter and Venus
    // from the 1st of January 2023 at 10:00 UTC (Coordinated Universal Time).
    const datetime = new Date('2023-01-01T10:00:00Z')

    // Searching for the next conjunction between Jupiter and Venus within a year
    // of the given datetime.
    const conjunctions = findPlanetaryConjunctions(
      {
        from: datetime,
        to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24 * 60)
      },
      { latitude, longitude }
    )

    // We should find two conjunctions between Jupiter and Venus, Saturn and Venus,
    // Neptune and Venus, and Mercury and Venus.
    expect(conjunctions).toBeDefined()
    expect(conjunctions).toHaveLength(4)
  })

  it('should return the March 13th 2012 conjunction between Venus and Jupiter', () => {
    const datetime = new Date('2012-03-10T00:00:00Z')

    // Searching for the next conjunction between Mercury, Venus and Jupiter within a week
    // of the given datetime.
    const conjunctions = findPlanetaryConjunctions(
      {
        from: datetime,
        to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24 * 3)
      },
      { latitude, longitude },
      {
        angularSeparationThreshold: 4 // to spot the March 13th 2012 conjunction, we need to increase the threshold to 4 degrees
      }
    )

    expect(conjunctions).toBeDefined()
    expect(conjunctions).toHaveLength(1)

    const conjunction = Array.from(conjunctions.values()).at(0)

    expect(conjunction).toBeDefined()

    if (!conjunction) {
      throw new Error('Conjunction between Venus & Jupiter is not defined')
    }

    expect(conjunction.targets).toHaveLength(2)
    expect(conjunction.targets[0].name).toBe('Venus')
    expect(conjunction.targets[1].name).toBe('Jupiter')
  })

  it('should throw for a step of zero minutes', () => {
    // The whole of the interval is searched for the closest conjunctions, such that a step of zero
    // would never advance through it:
    const datetime = new Date('2012-03-10T00:00:00Z')

    for (const stepMinutes of [0, -0]) {
      expect(() =>
        findPlanetaryConjunctions(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for a step of less than zero minutes', () => {
    const datetime = new Date('2012-03-10T00:00:00Z')

    for (const stepMinutes of [-0.001, -1, -20, -1440, -Number.MAX_VALUE]) {
      expect(() =>
        findPlanetaryConjunctions(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for a step that is not finite', () => {
    const datetime = new Date('2012-03-10T00:00:00Z')

    for (const stepMinutes of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() =>
        findPlanetaryConjunctions(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw for an invalid step where the interval ends before it starts', () => {
    const datetime = new Date('2012-03-10T00:00:00Z')

    for (const stepMinutes of [0, -20, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() =>
        findPlanetaryConjunctions(
          { from: datetime, to: new Date(datetime.getTime() - 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should throw an Error for an invalid step without mutating the interval', () => {
    const interval = {
      from: new Date('2012-03-10T00:00:00Z'),
      to: new Date('2012-03-11T00:00:00Z')
    }

    expect(() =>
      findPlanetaryConjunctions(interval, { latitude, longitude }, { stepMinutes: 0 })
    ).toThrow(Error)

    expect(interval.from).toEqual(new Date('2012-03-10T00:00:00Z'))

    expect(interval.to).toEqual(new Date('2012-03-11T00:00:00Z'))
  })

  it('should fall back to the default step when the step is not specified', () => {
    const interval = {
      from: new Date('2012-03-10T00:00:00Z'),
      to: new Date('2012-03-13T00:00:00Z')
    }

    const expected = findPlanetaryConjunctions(
      interval,
      { latitude, longitude },
      { angularSeparationThreshold: 4, stepMinutes: 20 }
    )

    expect(expected).toHaveLength(1)

    expect(
      findPlanetaryConjunctions(
        interval,
        { latitude, longitude },
        { angularSeparationThreshold: 4 }
      )
    ).toEqual(expected)

    expect(
      findPlanetaryConjunctions(
        interval,
        { latitude, longitude },
        { angularSeparationThreshold: 4, stepMinutes: undefined }
      )
    ).toEqual(expected)

    // Without any parameters, the default angular separation threshold of three degrees applies:
    expect(findPlanetaryConjunctions(interval, { latitude, longitude })).toEqual(
      findPlanetaryConjunctions(interval, { latitude, longitude }, { stepMinutes: 20 })
    )

    expect(findPlanetaryConjunctions(interval, { latitude, longitude }, {})).toEqual(
      findPlanetaryConjunctions(interval, { latitude, longitude }, { stepMinutes: 20 })
    )
  })

  it('should resolve the conjunction on a multiple of the step for a step greater than zero', () => {
    const interval = {
      from: new Date('2012-03-10T00:00:00Z'),
      to: new Date('2012-03-13T00:00:00Z')
    }

    // Each step is a multiple of the one after it, such that a finer step can not resolve a wider
    // closest approach than a coarser one:
    let widest = 4

    for (const stepMinutes of [60, 20, 10]) {
      const conjunctions = findPlanetaryConjunctions(
        interval,
        { latitude, longitude },
        { angularSeparationThreshold: 4, stepMinutes }
      )

      expect(conjunctions).toHaveLength(1)

      const conjunction = conjunctions.get('Jupiter-Venus')

      if (!conjunction) {
        throw new Error('Conjunction between Venus & Jupiter is not defined')
      }

      const elapsed = conjunction.datetime.getTime() - interval.from.getTime()

      expect(elapsed % (stepMinutes * 60000)).toBe(0)

      expect(conjunction.datetime.getTime()).toBeGreaterThanOrEqual(interval.from.getTime())

      expect(conjunction.datetime.getTime()).toBeLessThanOrEqual(interval.to.getTime())

      expect(conjunction.angularSeparation).toBeLessThanOrEqual(widest)

      widest = conjunction.angularSeparation
    }
  })

  it('should only test the start of the interval for a step longer than the interval', () => {
    const interval = {
      from: new Date('2012-03-10T00:00:00Z'),
      to: new Date('2012-03-13T00:00:00Z')
    }

    // The closest approach of Venus and Jupiter across the interval, at which the two are in
    // conjunction, is taken as the start of an interval of a day:
    const closest = findPlanetaryConjunctions(
      interval,
      { latitude, longitude },
      { angularSeparationThreshold: 4 }
    ).get('Jupiter-Venus')

    if (!closest) {
      throw new Error('Conjunction between Venus & Jupiter is not defined')
    }

    const start = closest.datetime

    for (const stepMinutes of [1441, 2880, Number.MAX_SAFE_INTEGER]) {
      const conjunctions = findPlanetaryConjunctions(
        { from: start, to: new Date(start.getTime() + 1000 * 60 * 60 * 24) },
        { latitude, longitude },
        { angularSeparationThreshold: 4, stepMinutes }
      )

      // A step longer than the interval is the same as an interval of only its start:
      expect(conjunctions).toEqual(
        findPlanetaryConjunctions(
          { from: start, to: start },
          { latitude, longitude },
          { angularSeparationThreshold: 4 }
        )
      )

      expect(conjunctions.get('Jupiter-Venus')?.datetime).toEqual(start)
    }
  })
})

/*****************************************************************************************************************/

describe('findConjunctions()', () => {
  it('should be defined', () => {
    expect(findConjunctions).toBeDefined()
  })

  it('should find the conjunctions of the planets, the Moon and the stars over an interval', () => {
    const datetime = new Date('2023-01-01T10:00:00Z')

    const conjunctions = findConjunctions(
      {
        from: datetime,
        to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24 * 7)
      },
      { latitude, longitude }
    )

    expect(conjunctions).toBeDefined()
    expect(conjunctions.size).toBeGreaterThan(0)

    for (const [key, conjunction] of conjunctions) {
      // The key is the names of the two targets, sorted, and so it identifies the pair:
      expect(key).toBe([conjunction.targets[0].name, conjunction.targets[1].name].sort().join('-'))

      expect(conjunction.angularSeparation).toBeLessThanOrEqual(3)

      expect(Number.isFinite(conjunction.ra)).toBe(true)
      expect(Number.isFinite(conjunction.dec)).toBe(true)
    }
  })

  it('should resolve the Moon and the stars as well as the planets', () => {
    // The Moon travels the whole ecliptic in a month, and so over a month it passes close to one
    // of the planets, or to Spica or to Regulus, e.g., the targets beyond the planets are
    // resolved and are not omitted from the search:
    const datetime = new Date('2023-01-01T10:00:00Z')

    const conjunctions = findConjunctions(
      {
        from: datetime,
        to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24 * 30)
      },
      { latitude, longitude }
    )

    const names = new Set(
      Array.from(conjunctions.values()).flatMap(({ targets }) => targets.map(({ name }) => name))
    )

    expect(names.has('Moon') || names.has('Spica') || names.has('Regulus')).toBe(true)
  })

  it('should resolve the midpoint of a pair that straddles the zero of right ascension', () => {
    // The midpoint is taken on the celestial sphere, and not as the mean of the two right
    // ascensions, which places a pair either side of 0h at the opposite side of the sky:
    const datetime = new Date('2023-01-01T10:00:00Z')

    const conjunctions = findConjunctions(
      {
        from: datetime,
        to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24 * 30)
      },
      { latitude, longitude }
    )

    for (const conjunction of conjunctions.values()) {
      const [hither, tither] = conjunction.targets

      const { ra, dec } = getMidpointEquatorialCoordinate(hither, tither)

      expect(conjunction.ra).toBeCloseTo(ra, 9)
      expect(conjunction.dec).toBeCloseTo(dec, 9)
    }
  })

  it('should precess the stars to the epoch of the observation', () => {
    // Mercury passes within a quarter of a degree of Regulus on the 28th of July 2023. The
    // coordinates of Regulus are of the standard epoch, and the equinox carries it ~19 arcminutes
    // over the interval to 2023, which is an appreciable fraction of the 3° the conjunction is
    // resolved at, and so the star is precessed to the epoch of the observation:
    const datetime = new Date('2023-07-28T12:00:00Z')

    const conjunctions = findConjunctions(
      {
        from: datetime,
        to: new Date(datetime.getTime() + 1000 * 60 * 60 * 12)
      },
      { latitude, longitude }
    )

    const conjunction = conjunctions.get('Mercury-Regulus')

    expect(conjunction).toBeDefined()

    if (!conjunction) {
      throw new Error('Conjunction between Mercury & Regulus is not defined')
    }

    const regulus = conjunction.targets.find(({ name }) => name === 'Regulus')

    expect(regulus).toBeDefined()

    if (!regulus) {
      throw new Error('Regulus is not among the targets of the conjunction')
    }

    // The coordinate of Regulus at the standard epoch, e.g., as it is given to the search:
    const J2000 = { ra: 152.093, dec: 11.9672 }

    const precession = getCorrectionToEquatorialForPrecessionOfEquinoxes(
      conjunction.datetime,
      J2000
    )

    expect(regulus.ra).toBeCloseTo(J2000.ra + precession.ra, 9)
    expect(regulus.dec).toBeCloseTo(J2000.dec + precession.dec, 9)

    // The precession is not negligible against the threshold the conjunction is resolved at:
    expect(Math.abs(precession.ra)).toBeGreaterThan(0.1)
  })

  it('should throw for a step size that would never advance through the interval', () => {
    const datetime = new Date('2023-01-01T10:00:00Z')

    for (const stepMinutes of [0, -20, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() =>
        findConjunctions(
          { from: datetime, to: new Date(datetime.getTime() + 1000 * 60 * 60 * 24) },
          { latitude, longitude },
          { stepMinutes }
        )
      ).toThrow('Invalid step: stepMinutes must be finite and greater than zero')
    }
  })

  it('should resolve the Moon for the observer in the closest approach of Jupiter and the Moon', () => {
    const conjunctions = findConjunctions(
      {
        from: new Date('2027-01-23T12:00:00Z'),
        to: new Date('2027-01-24T12:00:00Z')
      },
      { latitude: 49.89, longitude: -6.35, elevation: 0 }
    )

    const conjunction = conjunctions.get('Jupiter-Moon')

    // From the centre of the Earth, the closest approach is instead 1.2646° at 23:20:
    expect(conjunction?.datetime).toEqual(new Date('2027-01-23T22:20:00Z'))
    expect(conjunction?.angularSeparation).toBeCloseTo(1.6487, 3)
  })

  it('should give the equatorial coordinate of the Moon as the observer sees it', () => {
    const conjunctions = findConjunctions(
      {
        from: new Date('2027-01-23T12:00:00Z'),
        to: new Date('2027-01-24T12:00:00Z')
      },
      { latitude: 49.89, longitude: -6.35, elevation: 0 }
    )

    const conjunction = conjunctions.get('Jupiter-Moon')

    const moon = conjunction?.targets.find(({ name }) => name === 'Moon')

    expect(moon?.ra).toBeCloseTo(146.3672, 3)
    expect(moon?.dec).toBeCloseTo(12.8315, 3)

    // The place of the Moon from the centre of the Earth is more than half a degree away in both:
    const geocentric = getLunarEquatorialCoordinate(new Date('2027-01-23T22:20:00Z'))

    expect(geocentric.ra).toBeCloseTo(145.8192, 3)
    expect(geocentric.dec).toBeCloseTo(13.4979, 3)
  })

  it('should resolve the midpoint of a pair from the Moon as the observer sees it', () => {
    const conjunctions = findConjunctions(
      {
        from: new Date('2027-01-23T12:00:00Z'),
        to: new Date('2027-01-24T12:00:00Z')
      },
      { latitude: 49.89, longitude: -6.35, elevation: 0 }
    )

    const conjunction = conjunctions.get('Jupiter-Moon')

    const planet = conjunction?.targets.find(({ name }) => name === 'Jupiter')

    expect(planet).toBeDefined()

    if (!planet) {
      throw new Error('Jupiter is not among the targets of the conjunction')
    }

    const { ra, dec } = getMidpointEquatorialCoordinate(planet, { ra: 146.3672, dec: 12.8315 })

    expect(conjunction?.ra).toBeCloseTo(ra, 3)
    expect(conjunction?.dec).toBeCloseTo(dec, 3)
  })

  it('should not resolve the Moon and Spica at the default threshold when the observer sees them further apart', () => {
    // From the centre of the Earth, the closest approach is 3.2022°, but the observer sees 4.0903°:
    const interval = {
      from: new Date('2026-12-31T12:00:00Z'),
      to: new Date('2027-01-01T12:00:00Z')
    }

    const observer = { latitude: 49.89, longitude: -6.35, elevation: 0 }

    expect(findConjunctions(interval, observer).has('Moon-Spica')).toBe(false)

    const conjunction = findConjunctions(interval, observer, {
      angularSeparationThreshold: 5
    }).get('Moon-Spica')

    expect(conjunction?.datetime).toEqual(new Date('2027-01-01T03:20:00Z'))
    expect(conjunction?.angularSeparation).toBeCloseTo(4.0903, 3)
  })

  it('should not change the closest approach of a pair without the Moon', () => {
    const conjunction = findConjunctions(
      {
        from: new Date('2026-12-31T12:00:00Z'),
        to: new Date('2027-01-01T12:00:00Z')
      },
      { latitude: 49.89, longitude: -6.35, elevation: 0 },
      { angularSeparationThreshold: 5 }
    ).get('Jupiter-Regulus')

    expect(conjunction?.datetime).toEqual(new Date('2026-12-31T21:40:00Z'))
    expect(conjunction?.angularSeparation).toBeCloseTo(3.755, 3)
  })

  it('should resolve the closest approach of Antares and the Moon', () => {
    const conjunction = findConjunctions(
      {
        from: new Date('2027-07-14T12:00:00Z'),
        to: new Date('2027-07-15T12:00:00Z')
      },
      { latitude: 49.89, longitude: -6.35, elevation: 0 }
    ).get('Antares-Moon')

    expect(conjunction?.datetime).toEqual(new Date('2027-07-14T19:20:00Z'))
    expect(conjunction?.angularSeparation).toBeCloseTo(0.8123, 3)
  })

  it('should resolve the closest approach of the Moon and the Pleiades', () => {
    // The Moon passes over the cluster, within a few arcminutes of Alcyone, its brightest star:
    const conjunction = findConjunctions(
      {
        from: new Date('2027-08-24T12:00:00Z'),
        to: new Date('2027-08-25T12:00:00Z')
      },
      { latitude: 49.89, longitude: -6.35, elevation: 0 }
    ).get('Moon-Pleiades')

    expect(conjunction?.datetime).toEqual(new Date('2027-08-24T23:20:00Z'))
    expect(conjunction?.angularSeparation).toBeCloseTo(0.0344, 3)
  })

  it('should resolve the closest approach of the Moon and Pollux', () => {
    const conjunction = findConjunctions(
      {
        from: new Date('2027-01-21T12:00:00Z'),
        to: new Date('2027-01-22T12:00:00Z')
      },
      { latitude: 49.89, longitude: -6.35, elevation: 0 },
      { angularSeparationThreshold: 5 }
    ).get('Moon-Pollux')

    expect(conjunction?.datetime).toEqual(new Date('2027-01-21T21:20:00Z'))
    expect(conjunction?.angularSeparation).toBeCloseTo(4.6381, 3)
  })

  it('should resolve the closest approach of Aldebaran and Venus', () => {
    const conjunction = findConjunctions(
      {
        from: new Date('2027-06-16T12:00:00Z'),
        to: new Date('2027-06-17T12:00:00Z')
      },
      { latitude: 49.89, longitude: -6.35, elevation: 0 },
      { angularSeparationThreshold: 5 }
    ).get('Aldebaran-Venus')

    expect(conjunction?.datetime).toEqual(new Date('2027-06-16T17:40:00Z'))
    expect(conjunction?.angularSeparation).toBeCloseTo(4.7525, 3)
  })

  it('should not resolve the Moon and Pollux at the default threshold', () => {
    const interval = {
      from: new Date('2027-01-21T12:00:00Z'),
      to: new Date('2027-01-22T12:00:00Z')
    }

    const observer = { latitude: 49.89, longitude: -6.35, elevation: 0 }

    expect(findConjunctions(interval, observer).has('Moon-Pollux')).toBe(false)

    // The pair is absent for its separation, and not because Pollux is missing from the search:
    expect(
      findConjunctions(interval, observer, { angularSeparationThreshold: 5 }).has('Moon-Pollux')
    ).toBe(true)
  })
})

/*****************************************************************************************************************/
