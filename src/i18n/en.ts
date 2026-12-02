import { enService } from './en.service'
import type { Messages } from './messages'

export const en: Messages = {
  app: {
    name: 'PC Doctor',
    language: 'Language',
    title: 'PC Doctor · Computer maintenance simulator',
  },
  scene: {
    label: '3D scene of the computer on the workbench',
    keyboardHelp:
      'With focus on the scene: arrow keys to orbit, plus and minus to zoom, zero to return to the overview.',
    loading: 'Setting up the workbench…',
    unavailableTitle: 'The 3D scene could not open',
    unavailableBody:
      'WebGL is not available in this browser. The parts list and their sheets still work.',
  },
  view: {
    label: 'View',
    assembled: 'Normal',
    exploded: 'Exploded',
    thermal: 'Thermal',
  },
  camera: {
    label: 'Camera',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Overview',
  },
  list: {
    title: 'Parts',
    hint: 'In removal order',
  },
  card: {
    emptyTitle: 'Pick a part',
    emptyBody:
      'Tap it in the scene or in the list. You will see what it is, which way it comes out and what has to come out first.',
    controlsTitle: 'Getting around',
    controls: [
      { action: 'Orbit', how: 'drag, or use the arrow keys with focus on the scene' },
      { action: 'Zoom', how: 'mouse wheel, pinch, or the plus and minus keys' },
      { action: 'Pan', how: 'drag with the right button or with two fingers' },
    ],
    whatTitle: 'What it is',
    removalTitle: 'How it comes out',
    blockedTitle: 'Remove these first',
    blockedNone: 'Nothing else. With the side panel off you reach it directly.',
    deselect: 'Release part',
    selectedPrefix: 'Selected part:',
  },
  parts: {
    'side-panel': {
      name: 'Side panel',
      what: 'The left cover of the case, tempered glass here. It is the way in to everything else.',
      removal:
        'Undo the two thumbscrews at the back and pull it sideways. Lay glass flat, never on its edge.',
    },
    'front-filter': {
      name: 'Front filter',
      what: 'Mesh that catches dust before the intake fan pulls it inside. It clogs faster than anything else.',
      removal: 'Held by clips or magnets: pull it forward, then wash or blow it out away from the PC.',
    },
    'top-filter': {
      name: 'Top filter',
      what: 'Magnetic mesh over the roof grille. It keeps dust from settling inside while the PC is off.',
      removal: 'Lift one corner and it comes straight up.',
    },
    'cable-pcie': {
      name: 'PCIe cable',
      what: 'Carries 12 V from the power supply to the graphics card. Without it the card will not start, or glitches under load.',
      removal: 'Press the latch and pull the connector, not the wires.',
    },
    'cable-atx': {
      name: '24-pin ATX cable',
      what: 'Main power for the motherboard: 12 V, 5 V and 3.3 V.',
      removal: 'There is a latch on one side. Press it and pull straight; it is usually stiff.',
    },
    'cable-eps': {
      name: '8-pin EPS cable',
      what: 'Powers the processor. It sits at the top left of the board and is easy to forget when reassembling.',
      removal: 'Latch pressed, straight pull. It looks like PCIe, but the two are not interchangeable.',
    },
    'cable-sata': {
      name: 'SATA cable',
      what: 'Carries data between the hard drive and the motherboard.',
      removal: 'It has a metal clip: press it and it slides out. It is fragile when bent.',
    },
    gpu: {
      name: 'Graphics card',
      what: 'Produces the picture. It has its own heatsink and two fans that collect dust underneath.',
      removal:
        'Remove the bracket screws at the back, open the PCIe slot latch and pull it straight away from the board.',
    },
    cooler: {
      name: 'Tower cooler',
      what: 'Moves heat off the processor: copper base, heat pipes, aluminium fins and a 120 mm fan.',
      removal:
        'Unplug its fan first. Loosen the screws in a cross pattern, a little at a time, and twist slightly to break the paste before lifting.',
    },
    'ram-a': {
      name: 'RAM, slot A2',
      what: 'A DIMM memory module. A poorly seated module is the classic cause of a PC that powers on with no picture.',
      removal: 'Open the tabs at both ends and the module comes out perpendicular to the board.',
    },
    'ram-b': {
      name: 'RAM, slot B2',
      what: 'Second DIMM module. It runs in dual channel with the one in slot A2.',
      removal: 'Open the tabs at both ends and the module comes out perpendicular to the board.',
    },
    cpu: {
      name: 'Processor',
      what: 'The processor in its socket. The metal lid spreads heat into the cooler through the thermal paste.',
      removal: 'Release the socket lever and lift it straight up by the edges. Never touch the contacts.',
    },
    m2: {
      name: 'M.2 SSD',
      what: 'A solid-state drive the size of a stick of gum, screwed straight onto the board.',
      removal: 'Remove its single screw; the module pops up at an angle and slides out.',
    },
    hdd: {
      name: '3.5" hard drive',
      what: 'A mechanical drive with spinning platters. It is the part most sensitive to knocks, and it clicks when it is about to fail.',
      removal: 'Unplug data and power, then slide it out of its bay towards the open side.',
    },
    'fan-front': {
      name: 'Front fan',
      what: 'A 120 mm fan that pulls fresh air into the case through the filter.',
      removal: 'Four screws from the front and its cable on the board. It comes out towards the inside.',
    },
    'fan-rear': {
      name: 'Rear fan',
      what: 'A 120 mm fan that pushes hot air out, lined up with the cooler.',
      removal: 'Four screws from the back and its cable on the board. It comes out towards the inside.',
    },
    psu: {
      name: 'Power supply',
      what: 'Turns mains power into the voltages the PC uses. It holds charge even when unplugged: replace it whole and never open it.',
      removal: 'With all its cables free, remove the four rear screws and slide it out of its bay.',
    },
    motherboard: {
      name: 'Motherboard',
      what: 'The circuit that connects everything: socket, memory slots, PCIe slots and rear ports.',
      removal:
        'It is the last thing out. With cables and cards gone, remove its nine screws and lift it off the standoffs.',
    },
    chassis: {
      name: 'Chassis',
      what: 'The steel frame. It is also the ground of the PC: the anti-static strap clips onto bare metal here.',
      removal: 'It stays. Everything else mounts on it.',
    },
  },
  service: enService,
}
