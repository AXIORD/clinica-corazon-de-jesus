import {
  Activity,
  Baby,
  Bone,
  Brain,
  BriefcaseMedical,
  Dna,
  Droplets,
  Ear,
  Eye,
  Flower2,
  HeartHandshake,
  HeartPulse,
  Salad,
  Stethoscope,
  Wind,
  type LucideIcon,
} from 'lucide-react'

/* -------------------------------------------------------------------------- */
/*  Datos reales de la Clínica Corazón de Jesús S.A.C. (ccj.com.pe)           */
/* -------------------------------------------------------------------------- */

export const CLINIC = {
  name: 'Clínica Corazón de Jesús S.A.C.',
  shortName: 'Clínica Corazón de Jesús',
  address: 'Av. Mariscal Benavides N.º 565',
  city: 'San Vicente de Cañete',
  region: 'Lima, Perú',
  centralLabel: '(01) 581-3115',
  centralHref: 'tel:+015813115',
  mobileA: '903 208 962',
  mobileAHref: 'tel:+51903208962',
  mobileB: '997 557 064',
  mobileBHref: 'tel:+51997557064',
  founded: '2002',
  mapsHref:
    'https://www.google.com/maps/search/?api=1&query=Cl%C3%ADnica+Coraz%C3%B3n+de+Jes%C3%BAs+Av.+Mariscal+Benavides+565+San+Vicente+de+Ca%C3%B1ete',
} as const

export const NAV_LINKS = [
  { id: 'servicios', label: 'Servicios' },
  { id: 'especialidades', label: 'Especialidades' },
  { id: 'clinica', label: 'La clínica' },
  { id: 'equipo', label: 'Equipo' },
  { id: 'ubicacion', label: 'Ubicación' },
] as const

export const STATS: { value: string; unit?: string; label: string }[] = [
  { value: '24', unit: 'h', label: 'Emergencia todos los días del año' },
  { value: '+25', label: 'Especialidades médicas y quirúrgicas' },
  { value: '1.5', unit: 'T', label: 'Resonancia magnética digital' },
  { value: '2002', label: 'Cuidando a las familias de Cañete' },
]

export const EXTRA_SERVICES = [
  'Farmacia',
  'Óptica',
  'Sala de partos',
  'Banco de sangre',
  'Endoscopía y CPRE',
  'Audiometría y espirometría',
  'Densitometría ósea',
  'Habitaciones',
] as const

export const TECH_SPECS: { value: string; label: string; detail: string }[] = [
  { value: '1.5 T', label: 'Resonancia magnética', detail: 'Siemens Magnetom, resonancia digital de última generación.' },
  { value: 'Multicorte', label: 'Tomografía computarizada', detail: 'Estudios helicoidales de alta resolución.' },
  { value: 'Tomosíntesis', label: 'Mamografía digital', detail: 'Detección temprana con imagen 3D.' },
  { value: 'Tipo III', label: 'Ambulancia 24 h', detail: 'Traslados y atención de emergencia, todos los días.' },
]

export const SPECIALTIES: {
  id: string
  name: string
  shortName: string
  icon: LucideIcon
  description: string
  tags: string[]
}[] = [
  {
    id: 'medicina-general',
    name: 'Medicina General',
    shortName: 'Medicina General',
    icon: Stethoscope,
    description:
      'El primer contacto con tu salud: evaluamos tus síntomas, revisamos tus antecedentes y te orientamos hacia la especialidad que necesites.',
    tags: ['Evaluación integral', 'Prevención', 'Seguimiento'],
  },
  {
    id: 'ginecologia',
    name: 'Ginecología y Obstetricia',
    shortName: 'Ginecología',
    icon: Flower2,
    description:
      'Salud femenina integral y acompañamiento en el embarazo, el parto y el posparto, con sala de partos y control prenatal.',
    tags: ['Control prenatal', 'Sala de partos', 'Salud de la mujer'],
  },
  {
    id: 'oftalmologia',
    name: 'Oftalmología',
    shortName: 'Oftalmología',
    icon: Eye,
    description:
      'Evaluación y cirugía de la visión con la Dra. Grecia Cano: catarata, cirugía refractiva y queratocono, con equipos de última generación.',
    tags: ['Catarata', 'Cirugía refractiva', 'Queratocono'],
  },
  {
    id: 'cardiologia',
    name: 'Cardiología',
    shortName: 'Cardiología',
    icon: HeartPulse,
    description:
      'Evaluación cardiovascular, control de la presión arterial y pruebas como electrocardiograma y prueba de esfuerzo.',
    tags: ['Electrocardiograma', 'Prueba de esfuerzo', 'Control cardiovascular'],
  },
  {
    id: 'pediatria',
    name: 'Pediatría',
    shortName: 'Pediatría',
    icon: Baby,
    description:
      'Atención para niños y adolescentes, con foco en su crecimiento, desarrollo y prevención, siempre de la mano de su familia.',
    tags: ['Control del niño sano', 'Vacunas', 'Crecimiento y desarrollo'],
  },
  {
    id: 'cirugia-general',
    name: 'Cirugía General',
    shortName: 'Cirugía General',
    icon: BriefcaseMedical,
    description:
      'Evaluación y tratamiento quirúrgico de afecciones abdominales y generales, con seguimiento antes y después de la intervención.',
    tags: ['Cirugía abdominal', 'Procedimientos', 'Control posoperatorio'],
  },
  {
    id: 'traumatologia',
    name: 'Traumatología',
    shortName: 'Traumatología',
    icon: Bone,
    description:
      'Atención de lesiones y dolencias de huesos, articulaciones, músculos y ligamentos, con rehabilitación cuando tu caso lo requiere.',
    tags: ['Lesiones', 'Articulaciones', 'Rehabilitación'],
  },
  {
    id: 'urologia',
    name: 'Urología',
    shortName: 'Urología',
    icon: Droplets,
    description:
      'Prevención, diagnóstico y tratamiento de las enfermedades del aparato urinario y del sistema reproductor masculino.',
    tags: ['Vías urinarias', 'Próstata', 'Salud masculina'],
  },
  {
    id: 'reumatologia',
    name: 'Reumatología',
    shortName: 'Reumatología',
    icon: Activity,
    description:
      'Diagnóstico y tratamiento de enfermedades inflamatorias y autoinmunes que afectan articulaciones, músculos y huesos.',
    tags: ['Artritis', 'Dolor articular', 'Enfermedades autoinmunes'],
  },
  {
    id: 'otorrinolaringologia',
    name: 'Otorrinolaringología',
    shortName: 'Otorrino',
    icon: Ear,
    description:
      'Cuidado de oído, nariz y garganta: audiometría en cabina insonora, evaluación auditiva y tratamiento de infecciones frecuentes.',
    tags: ['Audiometría', 'Oído', 'Nariz y garganta'],
  },
  {
    id: 'neumologia',
    name: 'Neumología',
    shortName: 'Neumología',
    icon: Wind,
    description:
      'Evaluación y tratamiento de enfermedades respiratorias, con espirometría para medir tu capacidad pulmonar.',
    tags: ['Espirometría', 'Asma', 'Vías respiratorias'],
  },
  {
    id: 'endocrinologia',
    name: 'Endocrinología',
    shortName: 'Endocrinología',
    icon: Dna,
    description:
      'Manejo de trastornos hormonales y metabólicos como diabetes, alteraciones de la tiroides y cambios en el peso.',
    tags: ['Diabetes', 'Tiroides', 'Metabolismo'],
  },
  {
    id: 'neurologia',
    name: 'Neurología',
    shortName: 'Neurología',
    icon: Brain,
    description:
      'Diagnóstico y seguimiento de enfermedades del sistema nervioso: cefaleas, epilepsia, trastornos del movimiento y secuelas neurológicas.',
    tags: ['Cefaleas', 'Epilepsia', 'Sistema nervioso'],
  },
  {
    id: 'nutricion',
    name: 'Nutrición',
    shortName: 'Nutrición',
    icon: Salad,
    description:
      'Orientación alimentaria personalizada para prevenir y acompañar el tratamiento de enfermedades crónicas, con metas realistas.',
    tags: ['Plan alimentario', 'Prevención', 'Acompañamiento'],
  },
  {
    id: 'psicologia',
    name: 'Psicología',
    shortName: 'Psicología',
    icon: HeartHandshake,
    description:
      'Acompañamiento emocional y evaluación psicolaboral, con herramientas para manejar el estrés, la ansiedad y la fatiga.',
    tags: ['Ansiedad', 'Estrés', 'Evaluación psicolaboral'],
  },
]

export const GALLERY: {
  src: string
  alt: string
  title: string
  caption: string
  meta: string
  position?: string
}[] = [
  {
    src: '/landing/imaging.webp',
    alt: 'Médico cirujano realizando un procedimiento guiado por ecografía en la Clínica Corazón de Jesús.',
    title: 'Diagnóstico por imagen',
    caption: 'Resonancia 1.5 T, tomografía multicorte, mamografía y ecografía.',
    meta: 'Centro de imágenes',
    position: '58% 50%',
  },
  {
    src: '/landing/oftalmologia.webp',
    alt: 'Oftalmóloga operando con microscopio quirúrgico en la Clínica Corazón de Jesús.',
    title: 'Oftalmología especializada',
    caption: 'Cirugía de catarata, refractiva y queratocono.',
    meta: 'Centro quirúrgico',
    position: '50% 35%',
  },
  {
    src: '/landing/cirugia.webp',
    alt: 'Equipo quirúrgico durante una operación en la Clínica Corazón de Jesús.',
    title: 'Quirófanos equipados',
    caption: 'Cirugía general, ginecológica y especializada.',
    meta: 'Cirugía',
    position: '50% 45%',
  },
  {
    src: '/landing/monitoreo.webp',
    alt: 'Anestesiólogo revisando el monitor de signos vitales en sala de operaciones.',
    title: 'Monitoreo continuo',
    caption: 'Vigilancia de signos vitales en cada procedimiento.',
    meta: 'Anestesiología',
    position: '50% 40%',
  },
  {
    src: '/landing/sede.webp',
    alt: 'Fachada de la Clínica Corazón de Jesús en la Av. Mariscal Benavides, San Vicente de Cañete.',
    title: 'Nuestra sede en Cañete',
    caption: 'Av. Mariscal Benavides N.º 565, San Vicente de Cañete.',
    meta: 'Sede única',
    position: '50% 35%',
  },
  {
    src: '/landing/equipo.webp',
    alt: 'Profesional asistencial de la Clínica Corazón de Jesús con uniforme azul.',
    title: 'Equipo asistencial',
    caption: 'Personas que se toman el tiempo de escucharte.',
    meta: 'Nuestro equipo',
    position: '50% 30%',
  },
  {
    src: '/landing/ecografia.webp',
    alt: 'Médico realizando una ecografía a un paciente en la Clínica Corazón de Jesús.',
    title: 'Ecografía 2D a 6D',
    caption: 'Diagnóstico oportuno y seguimiento cercano.',
    meta: 'Consulta y diagnóstico',
    position: '50% 35%',
  },
]

export const DOCTORS: {
  name: string
  initials: string
  role: string
  credentials: string[]
}[] = [
  {
    name: 'Dr. Patricio Cano',
    initials: 'PC',
    role: 'Director médico y fundador',
    credentials: [
      'Médico cirujano, Universidad Nacional Mayor de San Marcos.',
      'Especialista en Ginecología y Obstetricia, con maestría en Economía de la Salud.',
      'Más de 25 años de experiencia en diagnóstico por ecografía.',
    ],
  },
  {
    name: 'Dra. Grecia Cano',
    initials: 'GC',
    role: 'Oftalmología',
    credentials: [
      'Médico cirujano, Universidad Ricardo Palma.',
      'Especialista en Oftalmología por el CEMA, São Paulo (Brasil).',
      'Fellowship en catarata, cirugía refractiva y queratocono. Fundadora de Órama.',
    ],
  },
  {
    name: 'Dr. Carlos Saavedra',
    initials: 'CS',
    role: 'Salud Ocupacional y Neumología',
    credentials: [
      'Médico cirujano y especialista en Neumología, UNMSM.',
      'Magíster en Salud Ocupacional y doctor en Medicina.',
      'Catedrático de la Facultad de Medicina de San Marcos.',
    ],
  },
  {
    name: 'Dr. Carlos Culqui',
    initials: 'CC',
    role: 'Auditor médico',
    credentials: [
      'Médico cirujano, UNMSM, con posgrado en Cirugía General (UNFV).',
      'Magíster en Gerencia de la Salud, UNMSM.',
      'Auditor médico de Positiva y Rímac Seguros.',
    ],
  },
]

export const JOURNEY_STEPS: {
  index: string
  title: string
  description: string
  tags: string[]
}[] = [
  {
    index: '01',
    title: 'Llegas y te recibimos',
    description:
      'Te orientamos en recepción, validamos tus datos y abrimos tu atención. Si vienes por emergencia, te atendemos de inmediato.',
    tags: ['Recepción', 'Registro'],
  },
  {
    index: '02',
    title: 'Te escuchamos y evaluamos',
    description:
      'Registramos tus signos vitales y el médico revisa tu historia clínica para entender qué necesitas y cómo ayudarte.',
    tags: ['Signos vitales', 'Evaluación médica'],
  },
  {
    index: '03',
    title: 'Diagnóstico y tratamiento',
    description:
      'Si tu caso lo requiere, realizamos los estudios o exámenes de laboratorio. Recibes tu diagnóstico, receta e indicaciones claras.',
    tags: ['Laboratorio', 'Imágenes', 'Receta'],
  },
  {
    index: '04',
    title: 'Seguimos contigo',
    description:
      'Programamos tu control, te enviamos recordatorios y, si hubo hospitalización, coordinamos tu alta y egreso.',
    tags: ['Recordatorios', 'Alta y control'],
  },
]

export const CONVENIOS = [
  'Rímac Seguros',
  'La Positiva',
  'Sanitas',
  'MAPFRE',
  'Chubb',
  'Pacífico Seguros',
  'Grupo RedSalud',
] as const
