import type { Bed, Doctor, EmailTemplate, Medication, Patient } from '../types'
import { at, offsetDate } from '../lib/utils'

export const specialties = [
  'Medicina General',
  'Pediatría',
  'Ginecología y Obstetricia',
  'Medicina Fetal',
  'Cardiología',
  'Endocrinología',
  'Neurología',
  'Cirugía General',
  'Traumatología',
  'Oftalmología',
  'Nutrición',
  'Psicología',
  'Salud Ocupacional',
]

export const demoDoctors: Doctor[] = [
  { id: 'd1', name: 'Dra. Valeria Quispe', specialty: 'Cardiología', cmp: 'CMP 42871', color: '#0F766E', initials: 'VQ', schedule: 'Lun–Vie · 08:00–14:00', room: 'Consultorio 204' },
  { id: 'd2', name: 'Dr. Andrés Salazar', specialty: 'Medicina General', cmp: 'CMP 39120', color: '#3B7FA0', initials: 'AS', schedule: 'Lun–Sáb · 08:00–13:00', room: 'Consultorio 101' },
  { id: 'd3', name: 'Dra. Camila Paredes', specialty: 'Pediatría', cmp: 'CMP 45302', color: '#D1764F', initials: 'CP', schedule: 'Lun–Vie · 14:00–19:00', room: 'Consultorio 105' },
  { id: 'd4', name: 'Dr. Ricardo Yactayo', specialty: 'Cirugía General', cmp: 'CMP 37654', color: '#7868A8', initials: 'RY', schedule: 'Mar–Jue · 09:00–15:00', room: 'Consultorio 203' },
  { id: 'd5', name: 'Dra. Luciana Castro', specialty: 'Ginecología y Obstetricia', cmp: 'CMP 44118', color: '#B85F84', initials: 'LC', schedule: 'Lun–Vie · 09:00–16:00', room: 'Consultorio 108' },
  { id: 'd6', name: 'Dr. Fernando Ñaupari', specialty: 'Traumatología', cmp: 'CMP 40233', color: '#9A6A3D', initials: 'FÑ', schedule: 'Lun–Mié–Vie · 10:00–17:00', room: 'Consultorio 110' },
  { id: 'd7', name: 'Dra. Marisol Huamán', specialty: 'Endocrinología', cmp: 'CMP 46790', color: '#5E8B5A', initials: 'MH', schedule: 'Mar–Jue · 08:00–14:00', room: 'Consultorio 112' },
  { id: 'd8', name: 'Dr. Diego Arenas', specialty: 'Neurología', cmp: 'CMP 41985', color: '#44699B', initials: 'DA', schedule: 'Mié–Vie · 09:00–14:00', room: 'Consultorio 114' },
  { id: 'd9', name: 'Lic. Paola Ríos', specialty: 'Nutrición', cmp: 'CNP 51022', color: '#B0892C', initials: 'PR', schedule: 'Lun–Mié · 08:00–13:00', room: 'Consultorio 116' },
  { id: 'd10', name: 'Dr. Esteban Rojas', specialty: 'Oftalmología', cmp: 'CMP 38410', color: '#2C8585', initials: 'ER', schedule: 'Jue–Vie · 08:00–13:00', room: 'Consultorio 118' },
]

export const demoPatients: Patient[] = [
  {
    id: 'p1', historyNumber: 'HC-000241', dni: '09458213', name: 'Rosa Elvira Mendoza Quispe', birthDate: '1948-03-14', sex: 'Femenino',
    phone: '987 654 321', email: 'rosa.mendoza@correo.com', address: 'Jr. San Martín 245, San Vicente de Cañete', bloodType: 'O+', insurer: 'SIS',
    emergencyContact: { name: 'Luis Mendoza Quispe', phone: '987 111 222', relationship: 'Hijo' },
    allergies: ['Penicilina'],
    antecedents: [
      { id: 'a1', type: 'Cardiovascular', description: 'Hipertensión arterial en tratamiento', year: '2012' },
      { id: 'a2', type: 'Endocrino', description: 'Diabetes mellitus tipo 2', year: '2018' },
      { id: 'a3', type: 'Cardiovascular', description: 'Insuficiencia cardíaca con fracción de eyección reducida', year: '2023' },
    ],
    registeredAt: at(-420, 9, 15), avatarTone: 'coral',
  },
  {
    id: 'p2', historyNumber: 'HC-000238', dni: '15487962', name: 'José Luis Quispe Barrios', birthDate: '1954-07-22', sex: 'Masculino',
    phone: '986 231 774', email: 'jose.quispe@correo.com', address: 'Av. Benavides 812, San Vicente de Cañete', bloodType: 'A+', insurer: 'EsSalud',
    emergencyContact: { name: 'María Quispe Barrios', phone: '986 231 775', relationship: 'Hermana' },
    allergies: [],
    antecedents: [
      { id: 'a1', type: 'Respiratorio', description: 'EPOC leve', year: '2020' },
      { id: 'a2', type: 'Tóxico', description: 'Tabaquismo crónico (36 paquetes/año)', year: '1975' },
    ],
    registeredAt: at(-365, 10, 0), avatarTone: 'blue',
  },
  {
    id: 'p3', historyNumber: 'HC-000302', dni: '73214568', name: 'María Fernanda Ríos Campos', birthDate: '1997-01-09', sex: 'Femenino',
    phone: '912 554 208', email: 'maria.rios@correo.com', address: 'Calle Los Laureles 132, Imperial', bloodType: 'O+', insurer: 'SIS',
    emergencyContact: { name: 'Jorge Ríos Campos', phone: '912 554 209', relationship: 'Padre' },
    allergies: [],
    antecedents: [
      { id: 'a1', type: 'Ginecoobstétrico', description: 'Cesárea anterior', year: '2022' },
      { id: 'a2', type: 'Hematológico', description: 'Anemia gestacional leve', year: '2026' },
    ],
    registeredAt: at(-210, 11, 30), avatarTone: 'rose',
  },
  {
    id: 'p4', historyNumber: 'HC-000311', dni: '81234567', name: 'Mateo Sebastián Torres Ríos', birthDate: '2020-05-18', sex: 'Masculino',
    phone: '955 120 447', email: 'familia.torres@correo.com', address: 'AA.HH. Santa María 118, Nuevo Imperial', bloodType: 'B+', insurer: 'SIS',
    emergencyContact: { name: 'Karina Ríos Campos', phone: '955 120 448', relationship: 'Madre' },
    allergies: [],
    antecedents: [{ id: 'a1', type: 'Respiratorio', description: 'Asma leve intermitente', year: '2024' }],
    registeredAt: at(-180, 15, 20), avatarTone: 'amber',
  },
  {
    id: 'p5', historyNumber: 'HC-000219', dni: '21854796', name: 'Carmen Rosa Huamán Yactayo', birthDate: '1969-11-02', sex: 'Femenino',
    phone: '981 447 230', email: 'carmen.huaman@correo.com', address: 'Jr. Grau 401, San Luis de Cañete', bloodType: 'AB+', insurer: 'SIS',
    emergencyContact: { name: 'Roxana Huamán Yactayo', phone: '981 447 231', relationship: 'Hermana' },
    allergies: ['Cefalosporinas'],
    antecedents: [
      { id: 'a1', type: 'Digestivo', description: 'Colelitiasis sintomática', year: '2025' },
      { id: 'a2', type: 'Cardiovascular', description: 'Hipertensión arterial', year: '2019' },
    ],
    registeredAt: at(-540, 8, 45), avatarTone: 'plum',
  },
  {
    id: 'p6', historyNumber: 'HC-000287', dni: '44128579', name: 'Luis Alberto Paredes Soto', birthDate: '1981-04-27', sex: 'Masculino',
    phone: '999 331 605', email: 'luis.paredes@correo.com', address: 'Urb. Santa Rosa 214, Cerro Azul', bloodType: 'O-', insurer: 'Particular',
    emergencyContact: { name: 'Diana Paredes Soto', phone: '999 331 606', relationship: 'Hermana' },
    allergies: [],
    antecedents: [
      { id: 'a1', type: 'Traumatológico', description: 'Esguince de tobillo derecho recurrente', year: '2018' },
      { id: 'a2', type: 'Tóxico', description: 'Tabaquismo ocasional', year: '2010' },
    ],
    registeredAt: at(-260, 12, 10), avatarTone: 'sage',
  },
  {
    id: 'p7', historyNumber: 'HC-000298', dni: '70554412', name: 'Ana Lucía Flores Paredes', birthDate: '1992-09-12', sex: 'Femenino',
    phone: '967 880 214', email: 'ana.flores@correo.com', address: 'Jr. 28 de Julio 330, Quilmaná', bloodType: 'A+', insurer: 'EsSalud',
    emergencyContact: { name: 'Rosa Paredes Vargas', phone: '967 880 215', relationship: 'Madre' },
    allergies: [],
    antecedents: [
      { id: 'a1', type: 'Endocrino', description: 'Diabetes mellitus tipo 1 con bomba de insulina', year: '2010' },
      { id: 'a2', type: 'Endocrino', description: 'Hospitalización previa por cetoacidosis diabética', year: '2023' },
    ],
    registeredAt: at(-240, 16, 0), avatarTone: 'teal',
  },
  {
    id: 'p8', historyNumber: 'HC-000264', dni: '16789452', name: 'Jorge Enrique Salazar Dávila', birthDate: '1965-02-16', sex: 'Masculino',
    phone: '985 310 762', email: 'jorge.salazar@correo.com', address: 'Av. Mariscal Benavides 1204, San Vicente de Cañete', bloodType: 'O+', insurer: 'EsSalud',
    emergencyContact: { name: 'Patricia Salazar Dávila', phone: '985 310 763', relationship: 'Hija' },
    allergies: ['Aspirina'],
    antecedents: [
      { id: 'a1', type: 'Cardiovascular', description: 'Fibrilación auricular paroxística', year: '2021' },
      { id: 'a2', type: 'Metabólico', description: 'Dislipidemia mixta', year: '2017' },
      { id: 'a3', type: 'Cardiovascular', description: 'Hipertensión arterial', year: '2014' },
    ],
    registeredAt: at(-390, 11, 0), avatarTone: 'blue',
  },
  {
    id: 'p9', historyNumber: 'HC-000317', dni: '80456123', name: 'Sofía Valentina Campos Ríos', birthDate: '2018-08-30', sex: 'Femenino',
    phone: '944 760 118', email: 'familia.campos@correo.com', address: 'Calle San Pedro 76, San Antonio', bloodType: 'O+', insurer: 'SIS',
    emergencyContact: { name: 'Andrea Ríos Paredes', phone: '944 760 119', relationship: 'Madre' },
    allergies: [],
    antecedents: [
      { id: 'a1', type: 'Respiratorio', description: 'Asma bronquial desde los 4 años', year: '2022' },
      { id: 'a2', type: 'Alérgico', description: 'Rinitis alérgica estacional', year: '2023' },
    ],
    registeredAt: at(-150, 17, 40), avatarTone: 'coral',
  },
  {
    id: 'p10', historyNumber: 'HC-000209', dni: '09551247', name: 'Donato Vargas Huamán', birthDate: '1956-12-05', sex: 'Masculino',
    phone: '973 562 410', email: 'donato.vargas@correo.com', address: 'Centro Poblado Herbay Alto, San Vicente', bloodType: 'B+', insurer: 'SIS',
    emergencyContact: { name: 'Eulogio Vargas Huamán', phone: '973 562 411', relationship: 'Hermano' },
    allergies: [],
    antecedents: [
      { id: 'a1', type: 'Respiratorio', description: 'EPOC moderado', year: '2016' },
      { id: 'a2', type: 'Tóxico', description: 'Ex tabaquista (42 paquetes/año)', year: '1978' },
      { id: 'a3', type: 'Cardiovascular', description: 'Hipertensión arterial', year: '2018' },
    ],
    registeredAt: at(-610, 9, 30), avatarTone: 'amber',
  },
  {
    id: 'p11', historyNumber: 'HC-000321', dni: '76541238', name: 'Elena Soledad Ramos Poma', birthDate: '2002-06-21', sex: 'Femenino',
    phone: '920 414 785', email: 'elena.ramos@correo.com', address: 'Av. Las Palmas 540, San Vicente de Cañete', bloodType: 'A+', insurer: 'SIS',
    emergencyContact: { name: 'Rubén Ramos Poma', phone: '920 414 786', relationship: 'Padre' },
    allergies: [],
    antecedents: [{ id: 'a1', type: 'Ginecoobstétrico', description: 'Primigesta, control prenatal en la clínica', year: '2026' }],
    registeredAt: at(-90, 10, 15), avatarTone: 'sage',
  },
  {
    id: 'p12', historyNumber: 'HC-000315', dni: '41365987', name: 'Abigail Montes de Oca', birthDate: '1974-10-08', sex: 'Femenino',
    phone: '958 774 102', email: 'abigail.montes@correo.com', address: 'Jr. Lima 219, Imperial', bloodType: 'O+', insurer: 'SIS',
    emergencyContact: { name: 'Segundo Montes de Oca', phone: '958 774 103', relationship: 'Padre' },
    allergies: ['AINEs'],
    antecedents: [{ id: 'a1', type: 'Infeccioso', description: 'Dengue previo sin signos de alarma', year: '2021' }],
    registeredAt: at(-165, 14, 5), avatarTone: 'rose',
  },
  {
    id: 'p13', historyNumber: 'HC-000276', dni: '15623789', name: 'Teresa de Jesús Aguilar León', birthDate: '1963-03-30', sex: 'Femenino',
    phone: '994 102 558', email: 'teresa.aguilar@correo.com', address: 'Calle Comercio 145, Lunahuaná', bloodType: 'A-', insurer: 'Particular',
    emergencyContact: { name: 'Miguel Aguilar León', phone: '994 102 559', relationship: 'Hermano' },
    allergies: ['Penicilina'],
    antecedents: [
      { id: 'a1', type: 'Digestivo', description: 'Colecistitis crónica calculosa', year: '2025' },
      { id: 'a2', type: 'Cardiovascular', description: 'Hipertensión arterial controlada', year: '2019' },
    ],
    registeredAt: at(-300, 12, 0), avatarTone: 'teal',
  },
  {
    id: 'p14', historyNumber: 'HC-000324', dni: '43887215', name: 'Carlos Eduardo Mejía Rivas', birthDate: '1985-06-11', sex: 'Masculino',
    phone: '961 458 230', email: 'carlos.mejia@correo.com', address: 'Urb. San Pedro 318, San Vicente de Cañete', bloodType: 'O+', insurer: 'Particular',
    emergencyContact: { name: 'Paola Mejía Rivas', phone: '961 458 231', relationship: 'Hermana' },
    allergies: [],
    antecedents: [
      { id: 'a1', type: 'Metabólico', description: 'Dislipidemia mixta', year: '2024' },
      { id: 'a2', type: 'Nutricional', description: 'Obesidad grado I (IMC 31.4)', year: '2025' },
    ],
    registeredAt: at(-75, 9, 40), avatarTone: 'blue',
  },
  {
    id: 'p15', historyNumber: 'HC-000308', dni: '74128596', name: 'Valeria Nicole Sánchez Ponce', birthDate: '1999-02-14', sex: 'Femenino',
    phone: '916 302 774', email: 'valeria.sanchez@correo.com', address: 'Jr. Bolognesi 412, San Vicente de Cañete', bloodType: 'O+', insurer: 'SIS',
    emergencyContact: { name: 'Gustavo Sánchez Ponce', phone: '916 302 775', relationship: 'Padre' },
    allergies: [],
    antecedents: [
      { id: 'a1', type: 'Ginecoobstétrico', description: 'Gestante de 28 semanas, controles en la clínica', year: '2026' },
      { id: 'a2', type: 'Hematológico', description: 'Anemia ferropénica leve', year: '2026' },
    ],
    registeredAt: at(-195, 11, 20), avatarTone: 'plum',
  },
  {
    id: 'p16', historyNumber: 'HC-000319', dni: '44710832', name: 'Luis Miguel Chumpitaz Arce', birthDate: '1988-11-19', sex: 'Masculino',
    phone: '989 220 417', email: 'luis.chumpitaz@correo.com', address: 'Av. Circunvalación 210, San Vicente de Cañete', bloodType: 'B-', insurer: 'EsSalud',
    emergencyContact: { name: 'Rocío Chumpitaz Arce', phone: '989 220 418', relationship: 'Hermana' },
    allergies: ['Penicilina'],
    antecedents: [
      { id: 'a1', type: 'Digestivo', description: 'Gastritis crónica', year: '2022' },
      { id: 'a2', type: 'Traumatológico', description: 'Cirugía artroscópica de rodilla derecha', year: '2019' },
    ],
    registeredAt: at(-130, 16, 30), avatarTone: 'amber',
  },
  {
    id: 'p17', historyNumber: 'HC-000326', dni: '72154893', name: 'Micaela Antonella Prado Soto', birthDate: '1995-05-03', sex: 'Femenino',
    phone: '935 774 128', email: 'micaela.prado@correo.com', address: 'Calle Las Begonias 172, Imperial', bloodType: 'O+', insurer: 'Particular',
    emergencyContact: { name: 'Renzo Prado Soto', phone: '935 774 129', relationship: 'Hermano' },
    allergies: [], antecedents: [], registeredAt: at(-25, 14, 10), avatarTone: 'rose',
  },
  {
    id: 'p18', historyNumber: 'HC-000327', dni: '09887412', name: 'Víctor Raúl Castillo Núñez', birthDate: '1968-08-25', sex: 'Masculino',
    phone: '976 110 332', email: 'victor.castillo@correo.com', address: 'Jr. Ayacucho 508, San Vicente de Cañete', bloodType: 'A+', insurer: 'EsSalud',
    emergencyContact: { name: 'Elena Castillo Núñez', phone: '976 110 333', relationship: 'Hermana' },
    allergies: [], antecedents: [{ id: 'a1', type: 'Cardiovascular', description: 'Hipertensión arterial', year: '2022' }],
    registeredAt: at(-20, 10, 0), avatarTone: 'sage',
  },
  {
    id: 'p19', historyNumber: 'HC-000328', dni: '75412096', name: 'Daniela Alexandra Vega Morales', birthDate: '2002-01-27', sex: 'Femenino',
    phone: '942 305 118', email: 'daniela.vega@correo.com', address: 'Av. San Vicente 304, San Vicente de Cañete', bloodType: 'O+', insurer: 'Particular',
    emergencyContact: { name: 'Lucía Morales Rivera', phone: '942 305 119', relationship: 'Madre' },
    allergies: [], antecedents: [], registeredAt: at(-12, 9, 20), avatarTone: 'coral',
  },
  {
    id: 'p20', historyNumber: 'HC-000329', dni: '41587320', name: 'Rosa María Delgado Paredes', birthDate: '1979-04-19', sex: 'Femenino',
    phone: '962 887 410', email: 'rosa.delgado@correo.com', address: 'Jr. Progreso 167, Quilmaná', bloodType: 'B+', insurer: 'SIS',
    emergencyContact: { name: 'Julio Delgado Paredes', phone: '962 887 411', relationship: 'Hermano' },
    allergies: [], antecedents: [{ id: 'a1', type: 'Neurológico', description: 'Migraña sin aura', year: '2021' }],
    registeredAt: at(-9, 15, 45), avatarTone: 'teal',
  },
  {
    id: 'p21', historyNumber: 'HC-000330', dni: '82314750', name: 'Thiago Alonso Reyes Campos', birthDate: '2022-07-08', sex: 'Masculino',
    phone: '950 412 778', email: 'familia.reyes@correo.com', address: 'Calle Miraflores 210, San Vicente de Cañete', bloodType: 'O+', insurer: 'SIS',
    emergencyContact: { name: 'Diana Reyes Campos', phone: '950 412 779', relationship: 'Madre' },
    allergies: [], antecedents: [], registeredAt: at(-5, 10, 30), avatarTone: 'amber',
  },
]

const bed = (id: string, code: string, room: string, floor: number, area: Bed['area'], status: Bed['status'], extra?: Partial<Bed>): Bed => ({
  id, code, room, floor, area, status, ...extra,
})

export const demoBeds: Bed[] = [
  bed('bed-201a', '201-A', '201', 2, 'Hospitalización', 'ocupada', { patientId: 'p1', admissionId: 'adm1' }),
  bed('bed-201b', '201-B', '201', 2, 'Hospitalización', 'ocupada', { patientId: 'p2', admissionId: 'adm2' }),
  bed('bed-202a', '202-A', '202', 2, 'Hospitalización', 'ocupada', { patientId: 'p6', admissionId: 'adm6' }),
  bed('bed-202b', '202-B', '202', 2, 'Hospitalización', 'ocupada', { patientId: 'p7', admissionId: 'adm7' }),
  bed('bed-203a', '203-A', '203', 2, 'Hospitalización', 'ocupada', { patientId: 'p10', admissionId: 'adm10' }),
  bed('bed-203b', '203-B', '203', 2, 'Hospitalización', 'limpieza'),
  bed('bed-uci1', 'UCI-01', 'UCI', 3, 'UCI', 'ocupada', { patientId: 'p5', admissionId: 'adm5' }),
  bed('bed-uci2', 'UCI-02', 'UCI', 3, 'UCI', 'ocupada', { patientId: 'p8', admissionId: 'adm8' }),
  bed('bed-uci3', 'UCI-03', 'UCI', 3, 'UCI', 'disponible'),
  bed('bed-uci4', 'UCI-04', 'UCI', 3, 'UCI', 'disponible'),
  bed('bed-mat1', 'MAT-01', 'Maternidad', 2, 'Maternidad', 'ocupada', { patientId: 'p3', admissionId: 'adm3' }),
  bed('bed-mat2', 'MAT-02', 'Maternidad', 2, 'Maternidad', 'ocupada', { patientId: 'p11', admissionId: 'adm11' }),
  bed('bed-mat3', 'MAT-03', 'Maternidad', 2, 'Maternidad', 'disponible'),
  bed('bed-ped1', 'PED-01', 'Pediatría', 3, 'Pediatría', 'ocupada', { patientId: 'p4', admissionId: 'adm4' }),
  bed('bed-ped2', 'PED-02', 'Pediatría', 3, 'Pediatría', 'ocupada', { patientId: 'p9', admissionId: 'adm9' }),
  bed('bed-ped3', 'PED-03', 'Pediatría', 3, 'Pediatría', 'reservada'),
  bed('bed-ped4', 'PED-04', 'Pediatría', 3, 'Pediatría', 'disponible'),
  bed('bed-ais1', 'AIS-01', 'Aislamiento', 3, 'Aislamiento', 'ocupada', { patientId: 'p12', admissionId: 'adm12' }),
  bed('bed-ais2', 'AIS-02', 'Aislamiento', 3, 'Aislamiento', 'disponible'),
]

export const dailyRates: Record<Bed['area'], number> = {
  Hospitalización: 180,
  UCI: 650,
  Maternidad: 260,
  Pediatría: 190,
  Aislamiento: 220,
}

export const demoMedications: Medication[] = [
  { id: 'm1', name: 'Paracetamol 500 mg', generic: 'Paracetamol', presentation: 'Tableta', category: 'Analgésico', stock: 420, minStock: 80, unit: 'tableta', lot: 'PAR-2601', expiryDate: offsetDate(410), price: 0.6, location: 'Estante A-1', requiresPrescription: false },
  { id: 'm2', name: 'Furosemida 40 mg', generic: 'Furosemida', presentation: 'Tableta', category: 'Cardiovascular', stock: 96, minStock: 30, unit: 'tableta', lot: 'FUR-2602', expiryDate: offsetDate(215), price: 0.8, location: 'Estante B-2', requiresPrescription: true },
  { id: 'm3', name: 'Enalapril 10 mg', generic: 'Enalapril', presentation: 'Tableta', category: 'Cardiovascular', stock: 142, minStock: 40, unit: 'tableta', lot: 'ENA-2601', expiryDate: offsetDate(365), price: 1.1, location: 'Estante B-2', requiresPrescription: true },
  { id: 'm4', name: 'Ceftriaxona 1 g', generic: 'Ceftriaxona', presentation: 'Frasco ampolla', category: 'Antibiótico', stock: 28, minStock: 20, unit: 'frasco', lot: 'CEF-2603', expiryDate: offsetDate(150), price: 18.5, location: 'Estante C-1', requiresPrescription: true },
  { id: 'm5', name: 'Meropenem 1 g', generic: 'Meropenem', presentation: 'Frasco ampolla', category: 'Antibiótico', stock: 14, minStock: 15, unit: 'frasco', lot: 'MER-2602', expiryDate: offsetDate(180), price: 62, location: 'Refrigerado R-1', requiresPrescription: true },
  { id: 'm6', name: 'Insulina glargina 100 UI/mL', generic: 'Insulina glargina', presentation: 'Pluma precargada 3 mL', category: 'Endocrino', stock: 9, minStock: 8, unit: 'pluma', lot: 'INS-2601', expiryDate: offsetDate(95), price: 78, location: 'Refrigerado R-1', requiresPrescription: true },
  { id: 'm7', name: 'Salbutamol inhalador 100 mcg', generic: 'Salbutamol', presentation: 'Inhalador 200 dosis', category: 'Respiratorio', stock: 18, minStock: 10, unit: 'inhalador', lot: 'SAL-2601', expiryDate: offsetDate(240), price: 28, location: 'Estante A-3', requiresPrescription: true },
  { id: 'm8', name: 'Prednisona 20 mg', generic: 'Prednisona', presentation: 'Tableta', category: 'Antiinflamatorio', stock: 65, minStock: 25, unit: 'tableta', lot: 'PRE-2602', expiryDate: offsetDate(280), price: 1.8, location: 'Estante A-2', requiresPrescription: true },
  { id: 'm9', name: 'Omeprazol 20 mg', generic: 'Omeprazol', presentation: 'Cápsula', category: 'Gastrointestinal', stock: 210, minStock: 50, unit: 'cápsula', lot: 'OME-2601', expiryDate: offsetDate(400), price: 1.5, location: 'Estante A-1', requiresPrescription: false },
  { id: 'm10', name: 'Atorvastatina 20 mg', generic: 'Atorvastatina', presentation: 'Tableta', category: 'Cardiovascular', stock: 88, minStock: 30, unit: 'tableta', lot: 'ATO-2602', expiryDate: offsetDate(330), price: 2.2, location: 'Estante B-1', requiresPrescription: true },
  { id: 'm11', name: 'Sulfato ferroso 300 mg', generic: 'Sulfato ferroso', presentation: 'Tableta', category: 'Otro', stock: 160, minStock: 40, unit: 'tableta', lot: 'SUL-2601', expiryDate: offsetDate(260), price: 0.7, location: 'Estante A-2', requiresPrescription: false },
  { id: 'm12', name: 'Enoxaparina 40 mg/0.4 mL', generic: 'Enoxaparina', presentation: 'Jeringa prellenada', category: 'Cardiovascular', stock: 22, minStock: 12, unit: 'jeringa', lot: 'ENO-2603', expiryDate: offsetDate(170), price: 32, location: 'Estante C-2', requiresPrescription: true },
  { id: 'm13', name: 'Ketoprofeno 100 mg', generic: 'Ketoprofeno', presentation: 'Ampolla 2 mL', category: 'Antiinflamatorio', stock: 7, minStock: 10, unit: 'ampolla', lot: 'KET-2512', expiryDate: offsetDate(45), price: 9.5, location: 'Estante C-2', requiresPrescription: true },
  { id: 'm14', name: 'Cloruro de sodio 0.9% 1000 mL', generic: 'Cloruro de sodio', presentation: 'Bolsa', category: 'Otro', stock: 34, minStock: 20, unit: 'bolsa', lot: 'CLN-2602', expiryDate: offsetDate(300), price: 12, location: 'Almacén general', requiresPrescription: true },
  { id: 'm15', name: 'Guantes de nitrilo M', generic: 'Guante de examen', presentation: 'Caja x 100 unidades', category: 'Insumo', stock: 12, minStock: 15, unit: 'caja', lot: 'GUA-2601', expiryDate: offsetDate(500), price: 38, location: 'Almacén general', requiresPrescription: false },
  { id: 'm16', name: 'Jeringa 5 mL', generic: 'Jeringa descartable', presentation: 'Caja x 100 unidades', category: 'Insumo', stock: 44, minStock: 15, unit: 'caja', lot: 'JER-2601', expiryDate: offsetDate(450), price: 29, location: 'Almacén general', requiresPrescription: false },
  { id: 'm17', name: 'Amoxicilina 500 mg', generic: 'Amoxicilina', presentation: 'Cápsula', category: 'Antibiótico', stock: 0, minStock: 30, unit: 'cápsula', lot: 'AMO-2602', expiryDate: offsetDate(200), price: 1.2, location: 'Estante C-1', requiresPrescription: true },
  { id: 'm18', name: 'Ibuprofeno 400 mg', generic: 'Ibuprofeno', presentation: 'Tableta', category: 'Antiinflamatorio', stock: 75, minStock: 25, unit: 'tableta', lot: 'IBU-2601', expiryDate: offsetDate(310), price: 0.8, location: 'Estante A-1', requiresPrescription: false },
  { id: 'm19', name: 'Metformina 850 mg', generic: 'Metformina', presentation: 'Tableta recubierta', category: 'Endocrino', stock: 120, minStock: 30, unit: 'tableta', lot: 'MET-2602', expiryDate: offsetDate(340), price: 0.9, location: 'Estante B-3', requiresPrescription: true },
  { id: 'm20', name: 'Ácido fólico 5 mg', generic: 'Ácido fólico', presentation: 'Tableta', category: 'Otro', stock: 145, minStock: 35, unit: 'tableta', lot: 'ACI-2601', expiryDate: offsetDate(390), price: 0.5, location: 'Estante A-2', requiresPrescription: false },
]

export const demoTemplates: EmailTemplate[] = [
  {
    id: 'tpl-confirm', name: 'Confirmación de cita', type: 'Confirmación', active: true, updatedAt: at(-12, 10, 0),
    subject: 'Cita confirmada · {{especialidad}} — Clínica Corazón de Jesús',
    body: 'Estimado(a) {{paciente}}:\n\nLe confirmamos su cita de {{especialidad}} con {{medico}} para el {{fecha}} a las {{hora}} en nuestra sede de Av. Mariscal Benavides N.º 565, San Vicente de Cañete.\n\nPor favor, preséntese 15 minutos antes con su DNI.\n\nClínica Corazón de Jesús S.A.C.\nCentral: (01) 581-3115',
  },
  {
    id: 'tpl-reminder', name: 'Recordatorio de cita', type: 'Recordatorio', active: true, updatedAt: at(-20, 15, 30),
    subject: 'Le recordamos su cita del {{fecha}} — Clínica Corazón de Jesús',
    body: 'Hola, {{paciente}}:\n\nLe recordamos que tiene una cita de {{especialidad}} con {{medico}} el {{fecha}} a las {{hora}}. Si no puede asistir, puede reprogramarla comunicándose con nuestra central (01) 581-3115.\n\n¡Le esperamos!\nClínica Corazón de Jesús S.A.C.',
  },
  {
    id: 'tpl-reprog', name: 'Reprogramación de cita', type: 'Reprogramación', active: true, updatedAt: at(-18, 9, 0),
    subject: 'Su cita fue reprogramada para el {{fecha}}',
    body: 'Estimado(a) {{paciente}}:\n\nLe informamos que su cita de {{especialidad}} con {{medico}} fue reprogramada para el {{fecha}} a las {{hora}}. Lamentamos los inconvenientes ocasionados.\n\nSi desea otra fecha, contáctenos al (01) 581-3115.\n\nClínica Corazón de Jesús S.A.C.',
  },
  {
    id: 'tpl-cancel', name: 'Aviso de cancelación', type: 'Cancelación', active: true, updatedAt: at(-18, 9, 20),
    subject: 'Cancelación de cita · {{especialidad}}',
    body: 'Estimado(a) {{paciente}}:\n\nSu cita de {{especialidad}} programada para el {{fecha}} a las {{hora}} con {{medico}} ha sido cancelada. Puede comunicarse con nosotros al (01) 581-3115 para elegir una nueva fecha.\n\nClínica Corazón de Jesús S.A.C.',
  },
  {
    id: 'tpl-results', name: 'Resultados disponibles', type: 'Resultado listo', active: true, updatedAt: at(-8, 11, 15),
    subject: 'Sus resultados de laboratorio ya están disponibles',
    body: 'Estimado(a) {{paciente}}:\n\nLe informamos que los resultados de sus exámenes de laboratorio ya fueron validados y publicados. Puede revisarlos en su historia clínica o solicitar una copia en admisión presentando su DNI.\n\nClínica Corazón de Jesús S.A.C.',
  },
  {
    id: 'tpl-rx', name: 'Receta lista para recoger', type: 'Receta lista', active: false, updatedAt: at(-30, 16, 45),
    subject: 'Su receta está lista en nuestra farmacia',
    body: 'Estimado(a) {{paciente}}:\n\nSu receta médica se encuentra lista para ser recogida en la farmacia de la clínica, ubicada en Av. Mariscal Benavides N.º 565, San Vicente de Cañete. Horario de atención: las 24 horas.\n\nClínica Corazón de Jesús S.A.C.',
  },
]
