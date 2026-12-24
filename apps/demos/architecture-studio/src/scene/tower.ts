// src/scene/tower.ts
// 參數化幾何：由 TOWER_PARAMS 推導，buildTower(THREE, params) 回傳 Group。
// 本檔只 import type from 'three'，避免把 three 拉進主 bundle。

// no extra imports needed

export type TowerParams = {
  floors: number
  floorHeight: number
  coreWidth: number
  coreDepth: number
  slabOverhang: number
  slabThickness: number
  finCount: number
  setbackEvery: number
  setbackStep: number
}

export const TOWER_PARAMS: TowerParams = {
  floors: 28,
  floorHeight: 0.35,
  coreWidth: 1.6,
  coreDepth: 1.2,
  slabOverhang: 0.45,
  slabThickness: 0.06,
  finCount: 6,
  setbackEvery: 7,
  setbackStep: 0.18,
}

export type TowerBounds = { min: [number, number, number]; max: [number, number, number] }

export function towerBounds(p: TowerParams): TowerBounds {
  const height = p.floors * p.floorHeight + p.slabThickness
  const halfW = (p.coreWidth / 2 + p.slabOverhang) + 0.1
  const halfD = (p.coreDepth / 2 + p.slabOverhang) + 0.1
  return {
    min: [-halfW, 0, -halfD],
    max: [halfW, height, halfD],
  }
}

export function buildTower(THREE: typeof import('three'), p: TowerParams = TOWER_PARAMS): import('three').Group {
  const group = new THREE.Group()

  const slabW = p.coreWidth + p.slabOverhang * 2
  const slabD = p.coreDepth + p.slabOverhang * 2

  // 核心量體：退縮階梯
  const coreCount = Math.ceil(p.floors / p.setbackEvery)
  const coreGeo = new THREE.BoxGeometry(p.coreWidth, p.floorHeight * p.setbackEvery, p.coreDepth)
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x2a3340, metalness: 0.7, roughness: 0.35 })
  const coreInst = new THREE.InstancedMesh(coreGeo, coreMat, coreCount)
  const dummy = new THREE.Object3D()
  let idx = 0
  const setbacks = Math.floor(p.floors / p.setbackEvery)
  for (let s = 0; s <= setbacks; s++) {
    const floorsInBlock = s === setbacks ? p.floors - s * p.setbackEvery : p.setbackEvery
    if (floorsInBlock <= 0) continue
    const h = floorsInBlock * p.floorHeight
    const setback = s * p.setbackStep
    dummy.position.set(0, s * p.setbackEvery * p.floorHeight + h / 2, 0)
    dummy.scale.set(1 - setback, h / (p.floorHeight * p.setbackEvery), 1 - setback)
    dummy.updateMatrix()
    coreInst.setMatrixAt(idx++, dummy.matrix)
  }
  coreInst.count = idx
  coreInst.castShadow = true
  coreInst.receiveShadow = true
  group.add(coreInst)

  // 樓板：每層一片
  const slabGeo = new THREE.BoxGeometry(slabW, p.slabThickness, slabD)
  const slabMat = new THREE.MeshStandardMaterial({ color: 0x1a1f28, metalness: 0.8, roughness: 0.25 })
  const slabInst = new THREE.InstancedMesh(slabGeo, slabMat, p.floors)
  for (let f = 0; f < p.floors; f++) {
    const setback = Math.floor(f / p.setbackEvery) * p.setbackStep
    const scale = 1 - setback
    dummy.position.set(0, f * p.floorHeight, 0)
    dummy.scale.set(scale, 1, scale)
    dummy.updateMatrix()
    slabInst.setMatrixAt(f, dummy.matrix)
  }
  slabInst.castShadow = true
  slabInst.receiveShadow = true
  group.add(slabInst)

  // 垂直格柵：finCount 根，貫穿全高
  const finH = p.floors * p.floorHeight
  const finGeo = new THREE.BoxGeometry(0.04, finH, 0.04)
  const finMat = new THREE.MeshStandardMaterial({ color: 0x3a4555, metalness: 0.9, roughness: 0.2 })
  const finInst = new THREE.InstancedMesh(finGeo, finMat, p.finCount)
  const radius = (slabW / 2) + 0.05
  for (let i = 0; i < p.finCount; i++) {
    const angle = (i / p.finCount) * Math.PI * 2
    dummy.position.set(Math.cos(angle) * radius, finH / 2, Math.sin(angle) * radius)
    dummy.scale.set(1, 1, 1)
    dummy.rotation.set(0, -angle, 0)
    dummy.updateMatrix()
    finInst.setMatrixAt(i, dummy.matrix)
  }
  finInst.castShadow = true
  group.add(finInst)

  return group
}
