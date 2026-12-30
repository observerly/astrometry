/*****************************************************************************************************************/

// @author         Michael Roberts <michael@observerly.com>
// @package        @observerly/astrometry/asterisms
// @license        Copyright © 2021-2026 observerly

/*****************************************************************************************************************/

import type { MultiLineString, Position } from 'geojson'

import { describe, expect, it } from 'vitest'

/*****************************************************************************************************************/

import { type AsterismName, asterisms, constellations } from '../src'

/*****************************************************************************************************************/

// The lines of the figure of an asterism, e.g., the chains of [ra, dec] positions of its feature:
const getLines = (name: AsterismName): Position[][] =>
  (asterisms.get(name)?.feature.features[0].geometry as MultiLineString | undefined)?.coordinates ??
  []

/*****************************************************************************************************************/

// Every vertex of the figure of every constellation, e.g., '279.234735,38.783689' for Vega in Lyra:
const vertices = new Set(
  [...constellations.values()].flatMap(({ feature }) =>
    (feature.features[0].geometry as MultiLineString).coordinates.flat().map(String)
  )
)

/*****************************************************************************************************************/

describe('asterisms', () => {
  it('should be defined', () => {
    expect(asterisms).toBeDefined()
  })

  it('should contain all 15 asterisms', () => {
    expect(asterisms.size).toBe(15)
  })

  it('should hold the asterisms in alphabetical order', () => {
    expect([...asterisms.keys()]).toEqual([
      "Cassiopeia's W",
      'False Cross',
      'Great Diamond',
      'Great Square of Pegasus',
      'Keystone',
      'Northern Cross',
      "Orion's Belt",
      'Plough',
      'Sickle',
      'Southern Pointers',
      'Spring Triangle',
      'Summer Triangle',
      'Teapot',
      'Winter Hexagon',
      'Winter Triangle'
    ])
  })

  it.each<{ name: AsterismName }>([
    {
      name: "Cassiopeia's W"
    },
    {
      name: 'False Cross'
    },
    {
      name: 'Great Diamond'
    },
    {
      name: 'Great Square of Pegasus'
    },
    {
      name: 'Keystone'
    },
    {
      name: 'Northern Cross'
    },
    {
      name: "Orion's Belt"
    },
    {
      name: 'Plough'
    },
    {
      name: 'Sickle'
    },
    {
      name: 'Southern Pointers'
    },
    {
      name: 'Spring Triangle'
    },
    {
      name: 'Summer Triangle'
    },
    {
      name: 'Teapot'
    },
    {
      name: 'Winter Hexagon'
    },
    {
      name: 'Winter Triangle'
    }
  ])('should give $name as one MultiLineString feature named after it', ({ name }) => {
    const asterism = asterisms.get(name)

    expect(asterism?.name).toBe(name)
    expect(asterism?.feature.type).toBe('FeatureCollection')
    expect(asterism?.feature.features).toHaveLength(1)
    expect(asterism?.feature.features[0].type).toBe('Feature')
    expect(asterism?.feature.features[0].properties).toEqual({ name })
    expect(asterism?.feature.features[0].geometry.type).toBe('MultiLineString')
  })

  it.each<{ name: AsterismName; lengths: number[] }>([
    {
      name: "Cassiopeia's W",
      lengths: [5]
    },
    {
      name: 'False Cross',
      lengths: [2, 2]
    },
    {
      name: 'Great Diamond',
      lengths: [5]
    },
    {
      name: 'Great Square of Pegasus',
      lengths: [5]
    },
    {
      name: 'Keystone',
      lengths: [5]
    },
    {
      name: 'Northern Cross',
      lengths: [3, 3]
    },
    {
      name: "Orion's Belt",
      lengths: [3]
    },
    {
      name: 'Plough',
      lengths: [8]
    },
    {
      name: 'Sickle',
      lengths: [6]
    },
    {
      name: 'Southern Pointers',
      lengths: [2]
    },
    {
      name: 'Spring Triangle',
      lengths: [4]
    },
    {
      name: 'Summer Triangle',
      lengths: [4]
    },
    {
      name: 'Teapot',
      lengths: [6, 3, 4]
    },
    {
      name: 'Winter Hexagon',
      lengths: [7]
    },
    {
      name: 'Winter Triangle',
      lengths: [4]
    }
  ])('should give every line of $name with at least two positions', ({ name, lengths }) => {
    const lines = getLines(name)

    expect(lines.every(line => line.length >= 2)).toBe(true)

    // The number of positions of each line, where a closed line counts its first position twice:
    expect(lines.map(line => line.length)).toEqual(lengths)
  })

  it.each<{ name: AsterismName }>([
    {
      name: "Cassiopeia's W"
    },
    {
      name: 'False Cross'
    },
    {
      name: 'Great Diamond'
    },
    {
      name: 'Great Square of Pegasus'
    },
    {
      name: 'Keystone'
    },
    {
      name: 'Northern Cross'
    },
    {
      name: "Orion's Belt"
    },
    {
      name: 'Plough'
    },
    {
      name: 'Sickle'
    },
    {
      name: 'Southern Pointers'
    },
    {
      name: 'Spring Triangle'
    },
    {
      name: 'Summer Triangle'
    },
    {
      name: 'Teapot'
    },
    {
      name: 'Winter Hexagon'
    },
    {
      name: 'Winter Triangle'
    }
  ])('should give every position of $name as a vertex of a constellation', ({ name }) => {
    // A position that is not exactly a vertex of the figure of a constellation does not lie on a
    // star that the constellations draw, and so is listed in the failure:
    const positions = getLines(name).flat()

    expect(positions.length).toBeGreaterThan(0)
    expect(positions.filter(position => !vertices.has(String(position)))).toEqual([])
  })

  it.each<{ name: AsterismName }>([
    {
      name: 'Great Diamond'
    },
    {
      name: 'Great Square of Pegasus'
    },
    {
      name: 'Keystone'
    },
    {
      name: 'Spring Triangle'
    },
    {
      name: 'Summer Triangle'
    },
    {
      name: 'Teapot'
    },
    {
      name: 'Winter Hexagon'
    },
    {
      name: 'Winter Triangle'
    }
  ])('should close the figure of $name on its first position', ({ name }) => {
    const [line] = getLines(name)

    expect(line.at(-1)).toEqual(line[0])
  })

  it('should give the Summer Triangle as Vega, Deneb and Altair, closed on Vega', () => {
    const lines = getLines('Summer Triangle')

    expect(lines).toEqual([
      [
        [279.234735, 38.783689],
        [310.35798, 45.280339],
        [297.695827, 8.868321],
        [279.234735, 38.783689]
      ]
    ])

    expect(lines[0].at(-1)).toEqual(lines[0][0])
  })
})

/*****************************************************************************************************************/
