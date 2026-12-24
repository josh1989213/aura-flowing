import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { TOWER_PARAMS, buildTower, towerBounds } from './tower'

describe('towerBounds', () => {
  it('非零包圍盒', () => {
    const b = towerBounds(TOWER_PARAMS)
    expect(b.max[1]).toBeGreaterThan(b.min[1])
    expect(b.max[0] - b.min[0]).toBeGreaterThan(0)
  })
  it('高度與樓層數成正比', () => {
    const b = towerBounds(TOWER_PARAMS)
    expect(b.max[1]).toBeCloseTo(TOWER_PARAMS.floors * TOWER_PARAMS.floorHeight + TOWER_PARAMS.slabThickness, 1)
  })
})

describe('buildTower', () => {
  it('回傳 Group 有 3 個 InstancedMesh 子節點', () => {
    const g = buildTower(THREE, TOWER_PARAMS)
    expect(g.children.length).toBe(3)
    g.children.forEach((c) => {
      expect((c as THREE.InstancedMesh).isInstancedMesh).toBe(true)
    })
  })
  it('樓板數等於 floors', () => {
    const g = buildTower(THREE, TOWER_PARAMS)
    const slab = g.children[1] as THREE.InstancedMesh
    expect(slab.count).toBe(TOWER_PARAMS.floors)
  })
  it('格柵數等於 finCount', () => {
    const g = buildTower(THREE, TOWER_PARAMS)
    const fin = g.children[2] as THREE.InstancedMesh
    expect(fin.count).toBe(TOWER_PARAMS.finCount)
  })
  it('不同 params 產生不同樓板數', () => {
    const g = buildTower(THREE, { ...TOWER_PARAMS, floors: 10 })
    const slab = g.children[1] as THREE.InstancedMesh
    expect(slab.count).toBe(10)
  })
})
