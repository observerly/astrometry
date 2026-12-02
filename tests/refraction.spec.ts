/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/epoch
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import { describe, expect, it } from 'vitest'

/*****************************************************************************************************************/

import {
  convertEquatorialToHorizontal,
  DEFAULT_SURFACE_HUMIDITY,
  DEFAULT_SURFACE_PRESSURE,
  DEFAULT_SURFACE_TEMPERATURE,
  type EquatorialCoordinate,
  getAirmass,
  getAirRefractiveIndex,
  getCorrectionToHorizontalForRefraction,
  getRefraction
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
const betelgeuse: EquatorialCoordinate = { ra: 88.7929583, dec: 7.4070639 }

/*****************************************************************************************************************/

describe('getRefraction', () => {
  it('should be defined', () => {
    expect(getRefraction).toBeDefined()
  })

  it('should return the refraction correction to the observed object', () => {
    const target = convertEquatorialToHorizontal(
      datetime,
      {
        latitude,
        longitude
      },
      betelgeuse
    )

    expect(target.az).toBeCloseTo(134.43777898765828, 9)
    expect(target.alt).toBeCloseTo(72.78239710139869, 9)

    // At a temperature of 283.15 K and a pressure of one standard atmosphere, 101325 Pa:
    const R = getRefraction(target, 283.15, 101325)
    // N.B. Including the correction to zero at the zenith of Meeus, 0.0019279' × 101325 / 101000:
    expect(R).toBeCloseTo(0.005274180306644074, 9)
  })

  it("should be Sæmundsson's formula as stated at its reference conditions of 283.15 K and 101000 Pa", () => {
    // Sæmundsson's formula is stated at a temperature of 283.15 K and a pressure of 101000 Pa
    // (Meeus, Astronomical Algorithms, Chapter 16), and so it is unscaled at those conditions:
    for (const alt of [-0.57, 0, 10, 45, 89]) {
      // N.B. Including the correction to zero at the zenith of Meeus, to the precision of a double:
      const R =
        (1.02 / Math.tan(((alt + 10.3 / (alt + 5.11)) * Math.PI) / 180) + 0.00192792040346393) / 60

      expect(getRefraction({ alt, az: 0 }, 283.15, 101000)).toBe(R)
    }
  })

  it('should scale the refraction with the pressure relative to the reference pressure of 101000 Pa', () => {
    // The refraction at one standard atmosphere, 101325 Pa, is 101325 / 101000 of the refraction at
    // the reference pressure, at the same temperature:
    for (const alt of [0, 10, 45]) {
      const target = { alt, az: 0 }

      expect(
        getRefraction(target, 283.15, 101325) / getRefraction(target, 283.15, 101000)
      ).toBeCloseTo(101325 / 101000, 12)
    }
  })

  it('should return no correction for an object below the floor of the approximation', () => {
    // Below a true altitude of -1° the approximation is no longer physical, and an object there is
    // below the apparent horizon whatever the refraction:
    for (const alt of [-1.1, -18, -90]) {
      expect(getRefraction({ alt, az: 0 })).toBe(0)
    }
  })

  it('should refract an object below the horizon that is above the floor of the approximation', () => {
    // The Sun rises before it crosses the horizon geometrically, e.g., the refraction of an object
    // just below the horizon lifts it above it:
    for (const alt of [-0.1, -0.5, -0.9]) {
      expect(getRefraction({ alt, az: 0 })).toBeGreaterThan(0)
    }
  })

  it('should refract an object at a true altitude of -0.57 degrees to the horizon', () => {
    // The refraction at the horizon is ~34 arcminutes, e.g., the standard value, at the conditions
    // Sæmundsson's formula is stated at, 283.15 K and 101000 Pa, and so an object at a true altitude
    // of -0.57° is refracted to an apparent altitude of 0:
    const alt = -0.57

    const R = getRefraction({ alt, az: 0 }, 283.15, 101000)

    expect(R * 60).toBeCloseTo(34.4, 1)

    expect(alt + R).toBeCloseTo(0, 2)
  })

  it('should decrease monotonically with the altitude of the object', () => {
    // The refraction is greatest at the horizon, and vanishes at the zenith:
    let previous = Number.POSITIVE_INFINITY

    for (let alt = -1; alt <= 90; alt += 0.25) {
      const R = getRefraction({ alt, az: 0 })

      expect(R).toBeLessThanOrEqual(previous)

      previous = R
    }
  })

  it('should be the correction that getCorrectionToHorizontalForRefraction applies', () => {
    // The correction returned is the correction applied, at every altitude, e.g., the two functions
    // agree both above and below the horizon:
    for (let alt = -90; alt <= 90; alt += 0.5) {
      const target = { alt, az: 45 }

      expect(getCorrectionToHorizontalForRefraction(target).alt).toBeCloseTo(
        alt + getRefraction(target),
        9
      )
    }
  })

  it('should return no refraction for an object at the zenith at the default conditions', () => {
    // The light of an object at the zenith meets the layers of the atmosphere at normal incidence,
    // e.g., it is not bent, and so there is no refraction to correct for:
    expect(getRefraction({ alt: 90, az: 0 })).toBeCloseTo(0, 12)
  })

  it.each([
    {
      temperature: 283.15,
      pressure: 101000
    },
    {
      temperature: 273.15,
      pressure: 61500
    },
    {
      temperature: 303.15,
      pressure: 103000
    },
    {
      temperature: 253.15,
      pressure: 50000
    }
  ])(
    'should return no refraction for an object at the zenith at $temperature K and $pressure Pa',
    ({ temperature, pressure }) => {
      // The refraction at the zenith is zero before it is scaled for the temperature and the
      // pressure, and so it is zero whatever the conditions the observation is made at:
      expect(getRefraction({ alt: 90, az: 0 }, temperature, pressure)).toBeCloseTo(0, 12)
    }
  )

  it.each([
    {
      altitude: 90,
      lowerAltitude: 89.999
    },
    {
      altitude: 89.999,
      lowerAltitude: 89.99
    },
    {
      altitude: 89.99,
      lowerAltitude: 89.95
    },
    {
      altitude: 89.95,
      lowerAltitude: 89.9
    },
    {
      altitude: 89.9,
      lowerAltitude: 89.89
    },
    {
      altitude: 89.89,
      lowerAltitude: 89.88
    },
    {
      altitude: 89.88,
      lowerAltitude: 89.85
    },
    {
      altitude: 89.85,
      lowerAltitude: 89.75
    },
    {
      altitude: 89.75,
      lowerAltitude: 89.5
    },
    {
      altitude: 89.5,
      lowerAltitude: 89
    },
    {
      altitude: 89,
      lowerAltitude: 88.5
    },
    {
      altitude: 88.5,
      lowerAltitude: 88
    },
    {
      altitude: 88,
      lowerAltitude: 87.5
    },
    {
      altitude: 87.5,
      lowerAltitude: 87
    },
    {
      altitude: 87,
      lowerAltitude: 86.5
    },
    {
      altitude: 86.5,
      lowerAltitude: 86
    },
    {
      altitude: 86,
      lowerAltitude: 85.5
    },
    {
      altitude: 85.5,
      lowerAltitude: 85
    },
    {
      altitude: 85,
      lowerAltitude: 84.5
    },
    {
      altitude: 84.5,
      lowerAltitude: 84
    },
    {
      altitude: 84,
      lowerAltitude: 83.5
    },
    {
      altitude: 83.5,
      lowerAltitude: 83
    },
    {
      altitude: 83,
      lowerAltitude: 82.5
    },
    {
      altitude: 82.5,
      lowerAltitude: 82
    },
    {
      altitude: 82,
      lowerAltitude: 81.5
    },
    {
      altitude: 81.5,
      lowerAltitude: 81
    },
    {
      altitude: 81,
      lowerAltitude: 80.5
    },
    {
      altitude: 80.5,
      lowerAltitude: 80
    }
  ])(
    'should be non-negative at $altitude° and rise as the altitude falls to $lowerAltitude°',
    ({ altitude, lowerAltitude }) => {
      // The refraction lifts an object towards the zenith, and never pushes it away from it, e.g.,
      // it is non-negative up to and including the zenith, and grows towards the horizon:
      const R = getRefraction({ alt: altitude, az: 0 })

      expect(R).toBeGreaterThanOrEqual(0)

      expect(getRefraction({ alt: lowerAltitude, az: 0 })).toBeGreaterThan(R)
    }
  )

  it.each([
    {
      altitude: 0,
      temperature: 283.15,
      pressure: 101000
    },
    {
      altitude: 45,
      temperature: 283.15,
      pressure: 101000
    },
    {
      altitude: 0,
      temperature: 283.15,
      pressure: 101325
    },
    {
      altitude: 45,
      temperature: 283.15,
      pressure: 101325
    },
    {
      altitude: 0,
      temperature: 273.15,
      pressure: 61500
    },
    {
      altitude: 45,
      temperature: 273.15,
      pressure: 61500
    }
  ])(
    "should agree with Sæmundsson's formula to within 0.002 arcminutes at $altitude° at $temperature K and $pressure Pa",
    ({ altitude, temperature, pressure }) => {
      // Sæmundsson's formula as stated (Meeus, Astronomical Algorithms, Chapter 16), in arcminutes,
      // scaled for the temperature and the pressure from its reference conditions of 283.15 K and
      // 101000 Pa:
      const R =
        (1.02 / Math.tan(((altitude + 10.3 / (altitude + 5.11)) * Math.PI) / 180)) *
        (pressure / 101000) *
        (283.15 / temperature)

      expect(
        Math.abs(getRefraction({ alt: altitude, az: 0 }, temperature, pressure) * 60 - R)
      ).toBeLessThanOrEqual(0.002)
    }
  )
})

/*****************************************************************************************************************/

describe('getCorrectionToHorizontalForRefractione', () => {
  it('should be defined', () => {
    expect(getCorrectionToHorizontalForRefraction).toBeDefined()
  })

  it('should return the correctly adjusted horizontal coordinate adjusted for atmospheric refraction', () => {
    const target = convertEquatorialToHorizontal(
      datetime,
      {
        latitude,
        longitude
      },
      betelgeuse
    )

    expect(target.az).toBeCloseTo(134.43777898765828, 9)
    expect(target.alt).toBeCloseTo(72.78239710139869, 9)

    const { alt, az } = getCorrectionToHorizontalForRefraction(target)
    expect(az).toBe(target.az)
    expect(alt).toBeGreaterThanOrEqual(72.78762223276202)
    expect(alt).toBeLessThanOrEqual(73.0)
  })

  it('should leave an object at the zenith at the zenith at the default conditions', () => {
    // There is no refraction at the zenith, and so the correction leaves the object where it is:
    const { alt, az } = getCorrectionToHorizontalForRefraction({ alt: 90, az: 0 })

    expect(alt).toBeCloseTo(90, 12)

    expect(az).toBe(0)
  })

  it.each([
    {
      az: 45,
      temperature: 273.15,
      pressure: 61500
    },
    {
      az: 180,
      temperature: 303.15,
      pressure: 103000
    }
  ])(
    'should leave an object at the zenith at the zenith at $temperature K and $pressure Pa',
    ({ az, temperature, pressure }) => {
      // There is no refraction at the zenith whatever the conditions, and so the correction leaves
      // the object where it is:
      const target = getCorrectionToHorizontalForRefraction({ alt: 90, az }, temperature, pressure)

      expect(target.alt).toBeCloseTo(90, 12)

      expect(target.az).toBe(az)
    }
  )
})

/*****************************************************************************************************************/

describe('getAirmass', () => {
  it('should be defined', () => {
    expect(getAirmass).toBeDefined()
  })

  it('should return the airmass value for the observed object', () => {
    const target = convertEquatorialToHorizontal(
      datetime,
      {
        latitude,
        longitude
      },
      betelgeuse
    )

    expect(target.az).toBeCloseTo(134.43777898765828, 9)
    expect(target.alt).toBeCloseTo(72.78239710139869, 9)

    const X = getAirmass(target)
    expect(X).toBeCloseTo(1.0464788807785839, 9)
  })

  it('should return an airmass of 1 for an object at the zenith', () => {
    const target = convertEquatorialToHorizontal(
      datetime,
      {
        latitude,
        longitude
      },
      betelgeuse
    )

    expect(target.az).toBeCloseTo(134.43777898765828, 9)
    expect(target.alt).toBeCloseTo(72.78239710139869, 9)

    const X = getAirmass({ alt: 90, az: target.az })
    expect(X).toBeCloseTo(1)
  })

  it('should return the airmass value for the observed object at the horizon', () => {
    const target = convertEquatorialToHorizontal(
      datetime,
      {
        latitude,
        longitude
      },
      betelgeuse
    )

    expect(target.az).toBeCloseTo(134.43777898765828, 9)
    expect(target.alt).toBeCloseTo(72.78239710139869, 9)

    const { alt, az } = getCorrectionToHorizontalForRefraction(target)
    expect(az).toBe(target.az)
    expect(alt).toBeGreaterThanOrEqual(72.78762223276202)
    expect(alt).toBeLessThanOrEqual(73.0)

    // At the horizon the airmass is at a maximum of ~38:
    const X = getAirmass({ alt: 0, az })
    expect(X).toBeCloseTo(37.9196, 3)
  })

  it('should return an infinite airmass for an object below the horizon', () => {
    expect(getAirmass({ alt: -1, az: 0 })).toBe(Number.POSITIVE_INFINITY)
  })

  it('should increase monotonically as the altitude of the observed object decreases', () => {
    // The airmass at 30° is ~2, and at 10° is ~5.6, e.g., the airmass must increase
    // as the observed object approaches the horizon:
    expect(getAirmass({ alt: 30, az: 0 })).toBeCloseTo(1.9943, 3)
    expect(getAirmass({ alt: 10, az: 0 })).toBeCloseTo(5.586, 3)

    for (let alt = 1; alt <= 90; alt += 1) {
      expect(getAirmass({ alt: alt - 1, az: 0 })).toBeGreaterThan(getAirmass({ alt, az: 0 }))
    }
  })
})

/*****************************************************************************************************************/

describe('getAirRefractiveIndex', () => {
  it('should be defined', () => {
    expect(getAirRefractiveIndex).toBeDefined()
  })

  it('should return the refractive index of standard air for the He-Ne laser wavelength', () => {
    // Birch & Downs (1994) give a refractive index of 1.00027180 for dry air at 293.15 K and
    // 101325 Pascals, observed at the 633 × 10⁻⁹ m He-Ne laser wavelength:
    const n = getAirRefractiveIndex(633e-9, 293.15, 101325, 0)
    expect(n).toBeCloseTo(1.0002718, 7)
  })

  it('should return the refractive index of air for the default parameters', () => {
    const n = getAirRefractiveIndex()
    expect(n).toBe(1.0002827555732396)
  })

  it('should return unity for a vacuum, e.g., at zero pressure', () => {
    expect(getAirRefractiveIndex(550e-9, 293.15, 0, 0)).toBe(1)
  })

  it('should decrease as the wavelength of the observed light increases', () => {
    // The dispersion of air is such that blue light is refracted more than red light:
    const blue = getAirRefractiveIndex(400e-9, 293.15, 101325, 0)
    const red = getAirRefractiveIndex(700e-9, 293.15, 101325, 0)
    expect(blue).toBeGreaterThan(red)
  })

  it('should decrease as the temperature of the air increases', () => {
    const cold = getAirRefractiveIndex(550e-9, 273.15, 101325, 0)
    const warm = getAirRefractiveIndex(550e-9, 303.15, 101325, 0)
    expect(cold).toBeGreaterThan(warm)
  })

  it('should increase as the pressure of the air increases', () => {
    const low = getAirRefractiveIndex(550e-9, 293.15, 50000, 0)
    const high = getAirRefractiveIndex(550e-9, 293.15, 101325, 0)
    expect(high).toBeGreaterThan(low)
  })

  it('should decrease as the partial pressure of water vapour increases', () => {
    const dry = getAirRefractiveIndex(633e-9, 293.15, 101325, 0)
    const humid = getAirRefractiveIndex(633e-9, 293.15, 101325, 1333)
    expect(humid).toBeLessThan(dry)
    expect(humid).toBeCloseTo(1.0002713, 7)
  })

  it('should throw for a wavelength outside of the bounds of the equation', () => {
    expect(() => getAirRefractiveIndex(299e-9)).toThrow()
    expect(() => getAirRefractiveIndex(1701e-9)).toThrow()
    // The dispersion terms are singular at ~88 × 10⁻⁹ m and ~160 × 10⁻⁹ m:
    expect(() => getAirRefractiveIndex(1e-6 / Math.sqrt(130))).toThrow()
    expect(() => getAirRefractiveIndex(1e-6 / Math.sqrt(38.9))).toThrow()
  })

  it('should throw for a non-finite wavelength', () => {
    expect(() => getAirRefractiveIndex(Number.NaN)).toThrow()
    expect(() => getAirRefractiveIndex(Number.POSITIVE_INFINITY)).toThrow()
  })

  it('should throw for a temperature at or below zero Kelvin', () => {
    expect(() => getAirRefractiveIndex(550e-9, 0)).toThrow()
    expect(() => getAirRefractiveIndex(550e-9, -1)).toThrow()
    expect(() => getAirRefractiveIndex(550e-9, Number.NaN)).toThrow()
  })

  it('should throw for a negative or non-finite pressure', () => {
    expect(() => getAirRefractiveIndex(550e-9, 293.15, -1)).toThrow()
    expect(() => getAirRefractiveIndex(550e-9, 293.15, Number.NaN)).toThrow()
    expect(() => getAirRefractiveIndex(550e-9, 293.15, Number.POSITIVE_INFINITY)).toThrow()
  })

  it('should throw for a humidity greater than the pressure of the air', () => {
    expect(() => getAirRefractiveIndex(550e-9, 293.15, 101325, 101326)).toThrow()
    expect(() => getAirRefractiveIndex(550e-9, 293.15, 101325, -1)).toThrow()
    expect(() => getAirRefractiveIndex(550e-9, 293.15, 101325, Number.NaN)).toThrow()
  })

  it('should not throw for valid parameters', () => {
    expect(() => getAirRefractiveIndex()).not.toThrow()
    expect(() => getAirRefractiveIndex(300e-9, 293.15, 101325, 0)).not.toThrow()
    expect(() => getAirRefractiveIndex(1700e-9, 293.15, 101325, 1333)).not.toThrow()
    expect(() => getAirRefractiveIndex(550e-9, 293.15, 0, 0)).not.toThrow()
  })
})

/*****************************************************************************************************************/

describe('the default conditions at the surface', () => {
  it("should be the temperature Sæmundsson's formula is stated at and one standard atmosphere", () => {
    // The default temperature is the temperature the formula is stated at, 283.15 K, e.g., the
    // refraction at the default conditions is the standard ~34 arcminutes at the horizon that the
    // -0.833° of sunrise and sunset is drawn from, and so a caller that gives no conditions is not
    // returned a refraction that disagrees with that convention. The default pressure is one
    // standard atmosphere, 101325 Pa, which is 325 Pa above the pressure the formula is stated at:
    expect(DEFAULT_SURFACE_TEMPERATURE).toBe(283.15)
    expect(DEFAULT_SURFACE_PRESSURE).toBe(101325)

    // The humidity is the partial pressure of water vapour in the air, e.g., the air is dry:
    expect(DEFAULT_SURFACE_HUMIDITY).toBe(0)
  })

  it('should be what every function of the module falls back to', () => {
    // The conditions are resolved once, and so a function that is given them explicitly agrees
    // with the same function given none, e.g., the modules cannot drift apart again:
    const target = { alt: 10, az: 0 }

    expect(getRefraction(target)).toBe(
      getRefraction(target, DEFAULT_SURFACE_TEMPERATURE, DEFAULT_SURFACE_PRESSURE)
    )

    expect(getCorrectionToHorizontalForRefraction(target)).toEqual(
      getCorrectionToHorizontalForRefraction(
        target,
        DEFAULT_SURFACE_TEMPERATURE,
        DEFAULT_SURFACE_PRESSURE
      )
    )

    expect(getAirRefractiveIndex()).toBe(
      getAirRefractiveIndex(
        550e-9,
        DEFAULT_SURFACE_TEMPERATURE,
        DEFAULT_SURFACE_PRESSURE,
        DEFAULT_SURFACE_HUMIDITY
      )
    )
  })
})

/*****************************************************************************************************************/
