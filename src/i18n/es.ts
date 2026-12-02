import { esService } from './es.service'
import type { Messages } from './messages'

export const es: Messages = {
  app: {
    name: 'PC Doctor',
    language: 'Idioma',
    title: 'PC Doctor · Simulador de mantenimiento de computadores',
  },
  scene: {
    label: 'Escena 3D del computador sobre el banco de trabajo',
    keyboardHelp:
      'Con el foco en la escena: flechas para girar, más y menos para acercar o alejar, cero para volver a la vista general.',
    loading: 'Preparando el banco de trabajo…',
    unavailableTitle: 'No se pudo abrir la escena 3D',
    unavailableBody:
      'Este navegador no tiene WebGL disponible. La lista de piezas y sus fichas siguen funcionando.',
  },
  view: {
    label: 'Vista',
    assembled: 'Normal',
    exploded: 'Explosionada',
    thermal: 'Termografía',
  },
  camera: {
    label: 'Cámara',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    reset: 'Vista general',
  },
  list: {
    title: 'Piezas',
    hint: 'En orden de retiro',
  },
  card: {
    emptyTitle: 'Elige una pieza',
    emptyBody:
      'Tócala en la escena o en la lista. Verás qué es, por dónde sale y qué hay que retirar antes.',
    controlsTitle: 'Cómo moverte',
    controls: [
      { action: 'Girar', how: 'arrastra, o usa las flechas con el foco en la escena' },
      { action: 'Acercar', how: 'rueda del ratón, pellizco, o las teclas más y menos' },
      { action: 'Desplazar', how: 'arrastra con el botón derecho o con dos dedos' },
    ],
    whatTitle: 'Qué es',
    removalTitle: 'Cómo sale',
    blockedTitle: 'Hay que retirar antes',
    blockedNone: 'Nada más. Con el panel lateral fuera se llega directo.',
    deselect: 'Soltar pieza',
    selectedPrefix: 'Pieza seleccionada:',
  },
  parts: {
    'side-panel': {
      name: 'Panel lateral',
      what: 'La tapa del lado izquierdo del gabinete, aquí de vidrio templado. Es la puerta de entrada a todo lo demás.',
      removal:
        'Se sueltan los dos tornillos de mariposa de atrás y sale hacia el lado. El vidrio se apoya plano, nunca de canto.',
    },
    'front-filter': {
      name: 'Filtro frontal',
      what: 'Malla que atrapa el polvo antes de que el ventilador de entrada lo meta al equipo. Es lo que más rápido se tapa.',
      removal: 'Va a presión o con imanes: se tira hacia el frente y se lava o se sopla aparte.',
    },
    'top-filter': {
      name: 'Filtro superior',
      what: 'Malla magnética sobre la rejilla del techo. Evita que el polvo caiga dentro con el equipo apagado.',
      removal: 'Se levanta de una esquina y sale hacia arriba.',
    },
    'cable-pcie': {
      name: 'Cable PCIe',
      what: 'Lleva 12 V de la fuente a la tarjeta gráfica. Sin él la tarjeta no arranca o muestra artefactos bajo carga.',
      removal: 'Se presiona la pestaña del conector y se tira del conector, no de los hilos.',
    },
    'cable-atx': {
      name: 'Cable ATX de 24 pines',
      what: 'La alimentación principal de la placa base: entrega 12 V, 5 V y 3.3 V.',
      removal:
        'Tiene una pestaña de seguro en un costado. Se presiona y se tira recto; suele estar duro.',
    },
    'cable-eps': {
      name: 'Cable EPS de 8 pines',
      what: 'Alimenta el procesador. Va arriba a la izquierda de la placa y es fácil olvidarlo al rearmar.',
      removal: 'Pestaña presionada y tirón recto. Se parece al PCIe, pero no son intercambiables.',
    },
    'cable-sata': {
      name: 'Cable SATA',
      what: 'Lleva los datos entre el disco duro y la placa base.',
      removal: 'Tiene un clip metálico: se presiona y sale sin esfuerzo. Es frágil si se dobla.',
    },
    gpu: {
      name: 'Tarjeta gráfica',
      what: 'Genera la imagen. Tiene su propio disipador y dos ventiladores que se llenan de polvo por debajo.',
      removal:
        'Se quitan los tornillos del soporte trasero, se abre el seguro de la ranura PCIe y sale recta, alejándose de la placa.',
    },
    cooler: {
      name: 'Disipador de torre',
      what: 'Saca el calor del procesador: base de cobre, tubos de calor, aletas de aluminio y un ventilador de 120 mm.',
      removal:
        'Primero se desconecta su ventilador. Los tornillos se aflojan en cruz, poco a poco, y se gira levemente para despegar la pasta antes de levantar.',
    },
    'ram-a': {
      name: 'Memoria RAM, ranura A2',
      what: 'Módulo DIMM de memoria. Un módulo mal asentado es la causa clásica de un equipo que enciende sin dar imagen.',
      removal: 'Se abren las pestañas de los extremos y el módulo sale perpendicular a la placa.',
    },
    'ram-b': {
      name: 'Memoria RAM, ranura B2',
      what: 'Segundo módulo DIMM. Trabaja en doble canal con el de la ranura A2.',
      removal: 'Se abren las pestañas de los extremos y el módulo sale perpendicular a la placa.',
    },
    cpu: {
      name: 'Procesador',
      what: 'El procesador en su zócalo. La tapa metálica reparte el calor hacia el disipador a través de la pasta térmica.',
      removal:
        'Se libera la palanca del zócalo y se levanta recto, tomándolo por los bordes. Los contactos no se tocan.',
    },
    m2: {
      name: 'SSD M.2',
      what: 'Unidad de estado sólido, del tamaño de una barra de chicle, atornillada directo a la placa.',
      removal: 'Se quita su único tornillo; el módulo se levanta solo en ángulo y se desliza hacia fuera.',
    },
    hdd: {
      name: 'Disco duro de 3.5"',
      what: 'Disco mecánico de platos. Es la pieza más sensible a golpes y la que avisa con clics cuando va a fallar.',
      removal: 'Se desconectan datos y alimentación, y sale de su bahía hacia el lado abierto.',
    },
    'fan-front': {
      name: 'Ventilador frontal',
      what: 'Ventilador de 120 mm que mete aire fresco al gabinete a través del filtro.',
      removal: 'Cuatro tornillos desde el frente y su cable en la placa. Sale hacia el interior.',
    },
    'fan-rear': {
      name: 'Ventilador trasero',
      what: 'Ventilador de 120 mm que expulsa el aire caliente, alineado con el disipador.',
      removal: 'Cuatro tornillos desde atrás y su cable en la placa. Sale hacia el interior.',
    },
    psu: {
      name: 'Fuente de poder',
      what: 'Convierte la corriente de la toma en los voltajes del equipo. Guarda carga aun desconectada: se reemplaza completa y nunca se abre.',
      removal:
        'Con todos sus cables sueltos, se quitan los cuatro tornillos traseros y se desliza fuera de su bahía.',
    },
    motherboard: {
      name: 'Placa base',
      what: 'El circuito que conecta todo: zócalo, ranuras de memoria, ranuras PCIe y puertos traseros.',
      removal:
        'Es lo último que sale. Sin cables ni tarjetas, se quitan sus nueve tornillos y se separa de los soportes.',
    },
    chassis: {
      name: 'Chasis',
      what: 'La estructura de acero. También es la tierra del equipo: ahí, en metal sin pintura, se sujeta la pulsera antiestática.',
      removal: 'No se retira. Todo lo demás se monta sobre él.',
    },
  },
  service: esService,
}
