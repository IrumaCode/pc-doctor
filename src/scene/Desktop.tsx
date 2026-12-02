import { PARTS } from './catalog'
import { Chassis, FrontFilter, SidePanel, TopFilter } from './parts/desktop/Chassis'
import { CaseFan, Cooler } from './parts/desktop/Cooling'
import { Gpu } from './parts/desktop/Gpu'
import { Cpu, M2, Motherboard, Ram } from './parts/desktop/Motherboard'
import { CableAtx, CableEps, CablePcie, CableSata, Psu } from './parts/desktop/Power'
import { Hdd } from './parts/desktop/Storage'
import { PartRig } from './rigs/PartRig'

/** El equipo de escritorio completo: un modelo por pieza, cada uno en su rig. */
export function Desktop() {
  return (
    <>
      <PartRig id="chassis">
        <Chassis />
      </PartRig>
      <PartRig id="motherboard">
        <Motherboard />
      </PartRig>
      <PartRig id="psu">
        <Psu />
      </PartRig>
      <PartRig id="fan-rear">
        <CaseFan position={PARTS['fan-rear'].home} />
      </PartRig>
      <PartRig id="fan-front">
        <CaseFan position={PARTS['fan-front'].home} />
      </PartRig>
      <PartRig id="hdd">
        <Hdd />
      </PartRig>
      <PartRig id="m2">
        <M2 />
      </PartRig>
      <PartRig id="cpu">
        <Cpu />
      </PartRig>
      <PartRig id="ram-a">
        <Ram id="ram-a" z={PARTS['ram-a'].home[2]} />
      </PartRig>
      <PartRig id="ram-b">
        <Ram id="ram-b" z={PARTS['ram-b'].home[2]} />
      </PartRig>
      <PartRig id="cooler">
        <Cooler />
      </PartRig>
      <PartRig id="gpu">
        <Gpu />
      </PartRig>
      <PartRig id="cable-sata">
        <CableSata />
      </PartRig>
      <PartRig id="cable-eps">
        <CableEps />
      </PartRig>
      <PartRig id="cable-atx">
        <CableAtx />
      </PartRig>
      <PartRig id="cable-pcie">
        <CablePcie />
      </PartRig>
      <PartRig id="top-filter">
        <TopFilter />
      </PartRig>
      <PartRig id="front-filter">
        <FrontFilter />
      </PartRig>
      <PartRig id="side-panel">
        <SidePanel />
      </PartRig>
    </>
  )
}
