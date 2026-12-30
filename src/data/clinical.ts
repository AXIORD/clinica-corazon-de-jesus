import type {
  Admission, Appointment, Evolution, Indication, LabOrder, MedAdministration, NursingNote, Prescription, VitalRecord,
} from '../types'
import { at, dateKey, offsetDate, parseDateKey } from '../lib/utils'
import { demoDoctors } from './people'

export const demoAdmissions: Admission[] = [
  {
    id: 'adm1', patientId: 'p1', bedId: 'bed-201a', doctorId: 'd1', service: 'Cardiología',
    diagnosis: 'Insuficiencia cardíaca congestiva descompensada', cie10: 'I50.0',
    reason: 'Disnea progresiva de 5 días y edema de miembros inferiores.', admittedAt: at(-4, 10, 35),
    status: 'hospitalizado', severity: 'observación', diet: 'Hiposódica, 1,800 kcal',
  },
  {
    id: 'adm2', patientId: 'p2', bedId: 'bed-201b', doctorId: 'd2', service: 'Medicina General',
    diagnosis: 'Neumonía adquirida en la comunidad', cie10: 'J18.9',
    reason: 'Tos productiva, fiebre de 3 días y dificultad respiratoria.', admittedAt: at(-2, 22, 10),
    status: 'hospitalizado', severity: 'estable', diet: 'Blanda, buena hidratación',
  },
  {
    id: 'adm3', patientId: 'p3', bedId: 'bed-mat1', doctorId: 'd5', service: 'Ginecología y Obstetricia',
    diagnosis: 'Puerperio mediato post cesárea', cie10: 'O82',
    reason: 'Control postoperatorio y manejo de herida quirúrgica.', admittedAt: at(-1, 14, 20),
    status: 'hospitalizado', severity: 'recuperación', diet: 'Normocalórica, rica en hierro',
  },
  {
    id: 'adm4', patientId: 'p4', bedId: 'bed-ped1', doctorId: 'd3', service: 'Pediatría',
    diagnosis: 'Diarrea aguda con deshidratación leve', cie10: 'A09',
    reason: 'Deposiciones líquidas, vómitos y aceptación oral parcial.', admittedAt: at(-2, 16, 45),
    status: 'hospitalizado', severity: 'estable', diet: 'Fraccionada, suero oral',
  },
  {
    id: 'adm5', patientId: 'p5', bedId: 'bed-uci1', doctorId: 'd4', service: 'Cirugía General',
    diagnosis: 'Shock séptico de origen biliar', cie10: 'A41.9',
    reason: 'Dolor abdominal intenso, fiebre e hipotensión arterial.', admittedAt: at(-3, 19, 5),
    status: 'hospitalizado', severity: 'crítico', diet: 'Ayuno, nutrición parenteral total',
  },
  {
    id: 'adm6', patientId: 'p6', bedId: 'bed-202a', doctorId: 'd6', service: 'Traumatología',
    diagnosis: 'Fractura de tibia derecha post osteosíntesis', cie10: 'S82.2',
    reason: 'Dolor e inflamación local; control postoperatorio.', admittedAt: at(-5, 11, 30),
    status: 'hospitalizado', severity: 'recuperación', diet: 'Normocalórica, alta en proteínas',
  },
  {
    id: 'adm7', patientId: 'p7', bedId: 'bed-202b', doctorId: 'd7', service: 'Endocrinología',
    diagnosis: 'Cetoacidosis diabética resuelta', cie10: 'E14.1',
    reason: 'Hiperglicemia, náuseas y deshidratación.', admittedAt: at(-2, 8, 15),
    status: 'hospitalizado', severity: 'estable', diet: 'Diabética, 2,000 kcal',
  },
  {
    id: 'adm8', patientId: 'p8', bedId: 'bed-uci2', doctorId: 'd8', service: 'Neurología',
    diagnosis: 'ACV isquémico hemisférico izquierdo', cie10: 'I63.5',
    reason: 'Hemiparesia derecha de inicio brusco y desviación de comisura labial.', admittedAt: at(-1, 7, 40),
    status: 'hospitalizado', severity: 'crítico', diet: 'Enteral por sonda nasogástrica',
  },
  {
    id: 'adm9', patientId: 'p9', bedId: 'bed-ped2', doctorId: 'd3', service: 'Pediatría',
    diagnosis: 'Crisis asmática moderada', cie10: 'J45.9',
    reason: 'Sibilancias, tos y dificultad respiratoria de 12 horas de evolución.', admittedAt: at(-1, 21, 50),
    status: 'hospitalizado', severity: 'observación', diet: 'Normocalórica, fraccionada',
  },
  {
    id: 'adm10', patientId: 'p10', bedId: 'bed-203a', doctorId: 'd2', service: 'Medicina General',
    diagnosis: 'Descompensación de EPOC', cie10: 'J44.1',
    reason: 'Disnea de reposo y expectoración purulenta.', admittedAt: at(-6, 9, 25),
    status: 'hospitalizado', severity: 'estable', diet: 'Normocalórica, fraccionada',
  },
  {
    id: 'adm11', patientId: 'p11', bedId: 'bed-mat2', doctorId: 'd5', service: 'Ginecología y Obstetricia',
    diagnosis: 'Puerperio inmediato post parto vaginal', cie10: 'O80',
    reason: 'Trabajo de parto y atención del parto eutócico.', admittedAt: at(0, 6, 20),
    status: 'hospitalizado', severity: 'estable', diet: 'Normocalórica, buena hidratación',
  },
  {
    id: 'adm12', patientId: 'p12', bedId: 'bed-ais1', doctorId: 'd2', service: 'Medicina General',
    diagnosis: 'Dengue sin signos de alarma', cie10: 'A97.0',
    reason: 'Fiebre, mialgias y plaquetopenia en control.', admittedAt: at(-2, 13, 10),
    status: 'hospitalizado', severity: 'observación', diet: 'Hipolipídica, abundantes líquidos',
  },
  {
    id: 'adm13', patientId: 'p13', bedId: 'bed-203b', doctorId: 'd4', service: 'Cirugía General',
    diagnosis: 'Colecistitis crónica calculosa', cie10: 'K80.1',
    reason: 'Cirugía laparoscópica programada.', admittedAt: at(-20, 9, 0), dischargedAt: at(-14, 11, 30),
    status: 'egresado', severity: 'recuperación', diet: 'Hipolipídica',
  },
  {
    id: 'adm14', patientId: 'p16', bedId: 'bed-202a', doctorId: 'd6', service: 'Traumatología',
    diagnosis: 'Lesión meniscal de rodilla derecha', cie10: 'M23.2',
    reason: 'Artroscopía de rodilla derecha programada.', admittedAt: at(-12, 10, 0), dischargedAt: at(-9, 10, 15),
    status: 'egresado', severity: 'recuperación', diet: 'Normocalórica',
  },
]

export const demoEvolutions: Evolution[] = [
  {
    id: 'ev1', patientId: 'p1', admissionId: 'adm1', doctorId: 'd1', date: at(0, 8, 15), type: 'Evolución',
    diagnosis: 'Insuficiencia cardíaca congestiva descompensada',
    subjective: 'Paciente refiere menor dificultad respiratoria en reposo y tolera el decúbito a 30°. Orina con mayor frecuencia.',
    objective: 'PA 126/78 mmHg, FC 82 lpm, FR 20 rpm, SpO2 94% a aire ambiente. Edema ++/+++ en miembros inferiores, crepitantes basales escasos.',
    assessment: 'Mejoría clínica de la congestión pulmonar. Balance hídrico negativo de 680 mL en 24 h.',
    plan: 'Continuar diurético EV, monitorizar función renal y electrolitos. Solicitar NT-proBNP de control.',
    indications: ['Furosemida 40 mg VO c/24 h', 'Enalapril 10 mg VO c/12 h', 'Espironolactona 25 mg VO c/24 h', 'Balance hídrico estricto'],
    procedures: [],
  },
  {
    id: 'ev2', patientId: 'p5', admissionId: 'adm5', doctorId: 'd4', date: at(0, 7, 30), type: 'Evolución',
    diagnosis: 'Shock séptico de origen biliar',
    subjective: 'Paciente sedorrelajada, sin respuesta a estímulos verbales. Sin diuresis en las últimas 2 horas.',
    objective: 'PAM 62 mmHg con norepinefrina 0.12 mcg/kg/min. FC 112 lpm, T° 38.1 °C, SpO2 91% con FiO2 40%. Abdomen distendido, doloroso a la palpación profunda.',
    assessment: 'Shock séptico en fase de respuesta parcial. Persiste disfunción renal aguda (KDIGO 2) y lactato elevado.',
    plan: 'Optimizar reposición hídrica guiada por POCUS, continuar antibióticoterapia de amplio espectro y valorar drenaje biliar urgente.',
    indications: ['Meropenem 1 g EV c/8 h', 'Vancomicina 1 g EV c/12 h', 'Norepinefrina 0.12 mcg/kg/min EV infusión', 'Control de lactato c/6 h'],
    procedures: ['Colocación de catéter venoso central', 'Sonda vesical permanente'],
  },
  {
    id: 'ev3', patientId: 'p8', admissionId: 'adm8', doctorId: 'd8', date: at(0, 7, 45), type: 'Evolución',
    diagnosis: 'ACV isquémico hemisférico izquierdo',
    subjective: 'Paciente somnoliento, despierta a la voz, no emite lenguaje fluido. Familiares refieren último momento visto sano ayer 06:00 h.',
    objective: 'NIHSS 14. Hemiparesia derecha 2/5, desviación de comisura labial, afasia de expresión. PA 138/82 mmHg, FC 84 lpm, SpO2 95%.',
    assessment: 'ACV isquémico estable, fuera de ventana de trombolisis. Sin transformación hemorrágica en TAC de control.',
    plan: 'Mantener antiagregación, estatina y neuroprotección. Iniciar terapia física pasiva y valorar deglución.',
    indications: ['Clopidogrel 75 mg VO c/24 h', 'Atorvastatina 40 mg VO c/24 h', 'Enoxaparina 40 mg SC c/24 h', 'Control neurológico horario'],
    procedures: ['TAC cerebral simple de control'],
  },
  {
    id: 'ev4', patientId: 'p3', admissionId: 'adm3', doctorId: 'd5', date: at(0, 9, 0), type: 'Evolución',
    diagnosis: 'Puerperio mediato post cesárea',
    subjective: 'Paciente refiere dolor moderado en herida operatoria, controlado con analgesia. Tolera vía oral. Loquios normales.',
    objective: 'PA 116/74 mmHg, FC 80 lpm, T° 36.9 °C. Herida quirúrgica limpia, sin signos de infección. Útero involucionado.',
    assessment: 'Postoperatorio mediato favorable, adecuada evolución. Diuresis espontánea presente.',
    plan: 'Continuar analgesia y profilaxis gástrica. Retirar sonda vesical. Fomentar deambulación y lactancia materna.',
    indications: ['Ketoprofeno 100 mg EV c/8 h', 'Omeprazol 20 mg VO c/24 h', 'Sulfato ferroso 300 mg VO c/24 h'],
    procedures: ['Retiro de sonda vesical'],
  },
  {
    id: 'ev5', patientId: 'p4', admissionId: 'adm4', doctorId: 'd3', date: at(0, 8, 30), type: 'Evolución',
    diagnosis: 'Diarrea aguda con deshidratación leve',
    subjective: 'Madre refiere 4 deposiciones líquidas en las últimas 12 horas, sin sangre. Buen apetito, tolera suero oral.',
    objective: 'Paciente activo, hidratado, mucosas húmedas. FC 108 lpm, FR 28 rpm, T° 37.1 °C. Abdomen blando, ruidos presentes.',
    assessment: 'Diarrea aguda en mejoría, sin signos de deshidratación moderada. Adecuada tolerancia oral.',
    plan: 'Mantener plan de hidratación oral, zinc y control de deposiciones. Educación a la madre sobre signos de alarma.',
    indications: ['Sales de rehidratación oral 75 mL/kg', 'Zinc 20 mg VO c/24 h', 'Ondansetrón 2 mg EV c/8 h PRN'],
    procedures: [],
  },
  {
    id: 'ev6', patientId: 'p6', admissionId: 'adm6', doctorId: 'd6', date: at(-1, 9, 30), type: 'Evolución',
    diagnosis: 'Fractura de tibia derecha post osteosíntesis',
    subjective: 'Paciente refiere dolor moderado descendente en pierna derecha. Tolera carga parcial con andador.',
    objective: 'PA 122/78 mmHg, FC 82 lpm, T° 36.8 °C. Herida operatoria seca, afrontada. Movilidad distal conservada.',
    assessment: 'Postoperatorio favorable, buena evolución de partes blandas.',
    plan: 'Continuar anticoagulación profiláctica y analgesia. Iniciar terapia física. Prever alta en 48 h.',
    indications: ['Enoxaparina 40 mg SC c/24 h', 'Paracetamol 1 g EV c/8 h', 'Cefazolina 1 g EV c/8 h'],
    procedures: ['Curación de herida operatoria'],
  },
  {
    id: 'ev7', patientId: 'p10', admissionId: 'adm10', doctorId: 'd2', date: at(0, 8, 5), type: 'Evolución',
    diagnosis: 'Descompensación de EPOC',
    subjective: 'Paciente refiere menor disnea, puede completar frases cortas. Expectoración menos abundante.',
    objective: 'PA 124/76 mmHg, FC 84 lpm, FR 22 rpm, SpO2 93% con FiO2 28%. Sibilancias espiratorias difusas, buen murmullo vesicular.',
    assessment: 'Exacerbación de EPOC en mejoría clínica. Gasometría con acidosis respiratoria compensada.',
    plan: 'Continuar broncodilatadores nebulizados y corticoides sistémicos. Evaluar destete de oxígeno y alta médica en 24–48 h.',
    indications: ['Prednisona 40 mg VO c/24 h', 'Salbutamol/ipratropio nebulizado c/8 h', 'Azitromicina 500 mg VO c/24 h'],
    procedures: ['Gasometría arterial'],
  },
  {
    id: 'ev8', patientId: 'p2', admissionId: 'adm2', doctorId: 'd2', date: at(-1, 17, 0), type: 'Evolución',
    diagnosis: 'Neumonía adquirida en la comunidad',
    subjective: 'Paciente refiere tos menos frecuente y mejor tolerancia al decúbito. Sin escalofríos.',
    objective: 'T° 37.2 °C, FC 86 lpm, FR 21 rpm, SpO2 94% a aire ambiente. Crépitos en base derecha.',
    assessment: 'Neumonía en mejoría clínica tras 48 h de antibioticoterapia.',
    plan: 'Completar esquema antibiótico EV y luego continuar vía oral. Control radiológico al alta.',
    indications: ['Ceftriaxona 1 g EV c/24 h', 'Salbutamol inhalador 100 mcg c/8 h PRN', 'Paracetamol 500 mg VO c/8 h PRN'],
    procedures: [],
  },
  {
    id: 'ev9', patientId: 'p7', admissionId: 'adm7', doctorId: 'd7', date: at(-1, 8, 40), type: 'Evolución',
    diagnosis: 'Cetoacidosis diabética resuelta',
    subjective: 'Paciente refiere encontrarse mejor, sin náuseas ni vómitos. Tolera vía oral.',
    objective: 'PA 116/74 mmHg, FC 88 lpm, T° 36.7 °C, glucosa 156 mg/dL. Gasometría con pH 7.38, bicarbonato 22 mEq/L.',
    assessment: 'Cetoacidosis diabética resuelta. Brecha aniónica cerrada.',
    plan: 'Transición a insulina basal-bolo. Iniciar educación en conteo de carbohidratos y control de glucemia capilar.',
    indications: ['Insulina glargina 18 UI SC c/24 h', 'Insulina lispro 6 UI SC con comidas', 'Solución salina 0.9% 1000 mL EV c/12 h'],
    procedures: [],
  },
  {
    id: 'ev10', patientId: 'p9', admissionId: 'adm9', doctorId: 'd3', date: at(0, 8, 50), type: 'Evolución',
    diagnosis: 'Crisis asmática moderada',
    subjective: 'Madre refiere que la niña presentó menor tos nocturna y tolera mejor el decúbito. Sin fiebre.',
    objective: 'FC 110 lpm, FR 26 rpm, SpO2 95% a aire ambiente, T° 36.9 °C. Sibilancias espiratorias leves, tiraje subcostal ausente.',
    assessment: 'Crisis asmática en resolución. Buena respuesta a broncodilatadores.',
    plan: 'Espaciar nebulizaciones a c/6 h, mantener corticoide sistémico y educación en técnica inhalatoria.',
    indications: ['Salbutamol nebulizado 2.5 mg c/6 h', 'Budesonida nebulizada 0.5 mg c/12 h', 'Prednisolona 20 mg VO c/24 h'],
    procedures: ['Nebulización con salbutamol'],
  },
  {
    id: 'ev11', patientId: 'p12', admissionId: 'adm12', doctorId: 'd2', date: at(0, 8, 10), type: 'Evolución',
    diagnosis: 'Dengue sin signos de alarma',
    subjective: 'Paciente refiere cefalea leve y malestar general. Sin sangrado activo. Buena tolerancia oral.',
    objective: 'T° 37.4 °C, PA 112/70 mmHg, FC 88 lpm, SpO2 97%. Plaquetas 118,000/µL, hematocrito 39%. Sin petequias nuevas.',
    assessment: 'Dengue sin signos de alarma, en fase crítica con plaquetopenia leve en recuperación.',
    plan: 'Continuar hidratación oral y EV moderada. Control de hemograma en 12 h. Evitar AINEs.',
    indications: ['Paracetamol 500 mg VO c/8 h', 'Suero salino 0.9% 1000 mL EV c/24 h'],
    procedures: [],
  },
  {
    id: 'ev12', patientId: 'p11', admissionId: 'adm11', doctorId: 'd5', date: at(0, 7, 15), type: 'Ingreso',
    diagnosis: 'Puerperio inmediato post parto vaginal',
    subjective: 'Paciente refiere encontrarse bien, con molestias leves por entuertos. Inicio de lactancia materna.',
    objective: 'PA 112/70 mmHg, FC 84 lpm, T° 36.8 °C. Involución uterina adecuada, loquios rubros escasos. Recién nacido en buen estado.',
    assessment: 'Puerperio inmediato fisiológico. Sin complicaciones.',
    plan: 'Manejo expectante, analgesia a demanda, suplemento de hierro y consejería en planificación familiar.',
    indications: ['Paracetamol 1 g EV c/8 h PRN', 'Sulfato ferroso 300 mg VO c/24 h'],
    procedures: ['Atención del parto vaginal'],
  },
  {
    id: 'ev13', patientId: 'p1', admissionId: 'adm1', doctorId: 'd1', date: at(-4, 11, 0), type: 'Ingreso',
    diagnosis: 'Insuficiencia cardíaca congestiva descompensada',
    subjective: 'Paciente refiere disnea progresiva de 5 días, ortopnea y aumento de peso de 3 kg.',
    objective: 'PA 102/66 mmHg, FC 96 lpm, FR 24 rpm, SpO2 91%. Crépitos bibasales, edema ++/+++. NT-proBNP 3,480 pg/mL.',
    assessment: 'Insuficiencia cardíaca aguda descompensada, perfil B. Desencadenante probable: transgresión dietética.',
    plan: 'Diurético de asa EV, IECA, antagonista mineralocorticoide, restricción hídrica y control estricto de diuresis.',
    indications: ['Furosemida 40 mg EV c/12 h', 'Enalapril 5 mg VO c/12 h', 'Espironolactona 25 mg VO c/24 h', 'Restricción hídrica 1,200 mL/día'],
    procedures: ['Electrocardiograma de 12 derivaciones'],
  },
  {
    id: 'ev14', patientId: 'p14', doctorId: 'd7', date: at(-3, 10, 20), type: 'Evolución',
    diagnosis: 'Dislipidemia mixta y sobrepeso',
    subjective: 'Paciente acude a control por resultados alterados de perfil lipídico. Refiere sedentarismo y alimentación irregular.',
    objective: 'PA 128/82 mmHg, IMC 31.4 kg/m², circunferencia abdominal 104 cm. Resto del examen sin particularidades.',
    assessment: 'Dislipidemia mixta con riesgo cardiovascular moderado. Obesidad grado I.',
    plan: 'Iniciar atorvastatina 20 mg, metformina 850 mg y plan nutricional. Control en 8 semanas con perfil lipídico.',
    indications: ['Atorvastatina 20 mg VO c/24 h', 'Metformina 850 mg VO c/12 h'],
    procedures: [],
  },
  {
    id: 'ev15', patientId: 'p13', admissionId: 'adm13', doctorId: 'd4', date: at(-14, 10, 45), type: 'Alta',
    diagnosis: 'Postoperatorio de colecistectomía laparoscópica',
    subjective: 'Paciente refiere buena tolerancia oral, sin dolor abdominal significativo. Deposiciones presentes.',
    objective: 'PA 124/76 mmHg, FC 78 lpm, T° 36.7 °C. Herida quirúrgica seca, abdomen blando, no doloroso.',
    assessment: 'Postoperatorio favorable de colecisectomía laparoscópica por colelitiasis. Sin complicaciones.',
    plan: 'Alta médica con indicaciones generales, analgesia oral y control por consultorio en 7 días.',
    indications: ['Dieta hipolipídica por 2 semanas', 'Paracetamol 500 mg VO c/8 h PRN', 'Omeprazol 20 mg VO c/24 h'],
    procedures: ['Colecistectomía laparoscópica'],
  },
]

export const demoIndications: Indication[] = [
  { id: 'ind1', patientId: 'p1', doctorId: 'd1', date: at(0, 8, 20), medication: 'Furosemida 40 mg', dose: '40 mg', route: 'VO', frequency: 'c/24 h', duration: 'Hasta nuevo aviso', status: 'activa' },
  { id: 'ind2', patientId: 'p1', doctorId: 'd1', date: at(0, 8, 20), medication: 'Enalapril 10 mg', dose: '10 mg', route: 'VO', frequency: 'c/12 h', duration: 'Hasta nuevo aviso', status: 'activa' },
  { id: 'ind3', patientId: 'p1', doctorId: 'd1', date: at(-1, 8, 0), medication: 'Espironolactona 25 mg', dose: '25 mg', route: 'VO', frequency: 'c/24 h', duration: 'Hasta nuevo aviso', status: 'activa' },
  { id: 'ind4', patientId: 'p2', doctorId: 'd2', date: at(-1, 17, 10), medication: 'Ceftriaxona 1 g', dose: '1 g', route: 'EV', frequency: 'c/24 h', duration: '7 días', status: 'activa' },
  { id: 'ind5', patientId: 'p2', doctorId: 'd2', date: at(-1, 17, 10), medication: 'Salbutamol inhalador 100 mcg', dose: '2 puff', route: 'Inhalatoria', frequency: 'c/8 h PRN', duration: 'Según necesidad', status: 'activa' },
  { id: 'ind6', patientId: 'p2', doctorId: 'd2', date: at(-1, 17, 10), medication: 'Paracetamol 500 mg', dose: '500 mg', route: 'VO', frequency: 'c/8 h PRN', duration: 'Según dolor', status: 'activa' },
  { id: 'ind7', patientId: 'p3', doctorId: 'd5', date: at(0, 9, 5), medication: 'Ketoprofeno 100 mg', dose: '100 mg', route: 'EV', frequency: 'c/8 h', duration: '48 h', status: 'activa' },
  { id: 'ind8', patientId: 'p3', doctorId: 'd5', date: at(0, 9, 5), medication: 'Omeprazol 20 mg', dose: '20 mg', route: 'VO', frequency: 'c/24 h', duration: '5 días', status: 'activa' },
  { id: 'ind9', patientId: 'p3', doctorId: 'd5', date: at(0, 9, 5), medication: 'Sulfato ferroso 300 mg', dose: '300 mg', route: 'VO', frequency: 'c/24 h', duration: '30 días', status: 'activa' },
  { id: 'ind10', patientId: 'p4', doctorId: 'd3', date: at(0, 8, 35), medication: 'Sales de rehidratación oral', dose: '75 mL/kg', route: 'VO', frequency: 'Fraccionada', duration: '4 h', status: 'activa' },
  { id: 'ind11', patientId: 'p4', doctorId: 'd3', date: at(0, 8, 35), medication: 'Zinc 20 mg', dose: '20 mg', route: 'VO', frequency: 'c/24 h', duration: '10 días', status: 'activa' },
  { id: 'ind12', patientId: 'p4', doctorId: 'd3', date: at(-1, 8, 20), medication: 'Ondansetrón 2 mg', dose: '2 mg', route: 'EV', frequency: 'c/8 h PRN', duration: 'Según náuseas', status: 'activa' },
  { id: 'ind13', patientId: 'p5', doctorId: 'd4', date: at(0, 7, 35), medication: 'Meropenem 1 g', dose: '1 g', route: 'EV', frequency: 'c/8 h', duration: '14 días', status: 'activa', notes: 'Infundir en 30 minutos' },
  { id: 'ind14', patientId: 'p5', doctorId: 'd4', date: at(0, 7, 35), medication: 'Vancomicina 1 g', dose: '1 g', route: 'EV', frequency: 'c/12 h', duration: '14 días', status: 'activa', notes: 'Controlar niveles plasmáticos' },
  { id: 'ind15', patientId: 'p5', doctorId: 'd4', date: at(0, 7, 35), medication: 'Norepinefrina', dose: '0.12 mcg/kg/min', route: 'EV infusión', frequency: 'Continua', duration: 'Titular según PAM', status: 'activa' },
  { id: 'ind16', patientId: 'p6', doctorId: 'd6', date: at(-1, 9, 35), medication: 'Enoxaparina 40 mg', dose: '40 mg', route: 'SC', frequency: 'c/24 h', duration: '14 días', status: 'activa' },
  { id: 'ind17', patientId: 'p6', doctorId: 'd6', date: at(-1, 9, 35), medication: 'Paracetamol 1 g', dose: '1 g', route: 'EV', frequency: 'c/8 h', duration: '5 días', status: 'activa' },
  { id: 'ind18', patientId: 'p6', doctorId: 'd6', date: at(-1, 9, 35), medication: 'Cefazolina 1 g', dose: '1 g', route: 'EV', frequency: 'c/8 h', duration: '48 h', status: 'activa' },
  { id: 'ind19', patientId: 'p7', doctorId: 'd7', date: at(-1, 8, 45), medication: 'Insulina glargina', dose: '18 UI', route: 'SC', frequency: 'c/24 h', duration: 'Hasta nuevo aviso', status: 'activa' },
  { id: 'ind20', patientId: 'p7', doctorId: 'd7', date: at(-1, 8, 45), medication: 'Insulina lispro', dose: '6 UI', route: 'SC', frequency: 'Con comidas', duration: 'Hasta nuevo aviso', status: 'activa' },
  { id: 'ind21', patientId: 'p8', doctorId: 'd8', date: at(0, 7, 50), medication: 'Clopidogrel 75 mg', dose: '75 mg', route: 'VO', frequency: 'c/24 h', duration: 'Hasta nuevo aviso', status: 'activa' },
  { id: 'ind22', patientId: 'p8', doctorId: 'd8', date: at(0, 7, 50), medication: 'Atorvastatina 40 mg', dose: '40 mg', route: 'VO', frequency: 'c/24 h', duration: 'Hasta nuevo aviso', status: 'activa' },
  { id: 'ind23', patientId: 'p8', doctorId: 'd8', date: at(0, 7, 50), medication: 'Enoxaparina 40 mg', dose: '40 mg', route: 'SC', frequency: 'c/24 h', duration: 'Hasta nuevo aviso', status: 'activa' },
  { id: 'ind24', patientId: 'p9', doctorId: 'd3', date: at(0, 8, 55), medication: 'Salbutamol nebulizado', dose: '2.5 mg', route: 'Nebulización', frequency: 'c/6 h', duration: '48 h', status: 'activa' },
  { id: 'ind25', patientId: 'p9', doctorId: 'd3', date: at(0, 8, 55), medication: 'Budesonida nebulizada', dose: '0.5 mg', route: 'Nebulización', frequency: 'c/12 h', duration: '48 h', status: 'activa' },
  { id: 'ind26', patientId: 'p9', doctorId: 'd3', date: at(0, 8, 55), medication: 'Prednisolona 20 mg', dose: '20 mg', route: 'VO', frequency: 'c/24 h', duration: '5 días', status: 'activa' },
  { id: 'ind27', patientId: 'p10', doctorId: 'd2', date: at(0, 8, 10), medication: 'Prednisona 40 mg', dose: '40 mg', route: 'VO', frequency: 'c/24 h', duration: '5 días', status: 'activa' },
  { id: 'ind28', patientId: 'p10', doctorId: 'd2', date: at(0, 8, 10), medication: 'Salbutamol/ipratropio', dose: '1 nebulización', route: 'Nebulización', frequency: 'c/8 h', duration: '5 días', status: 'activa' },
  { id: 'ind29', patientId: 'p10', doctorId: 'd2', date: at(-1, 8, 15), medication: 'Azitromicina 500 mg', dose: '500 mg', route: 'VO', frequency: 'c/24 h', duration: '5 días', status: 'activa' },
  { id: 'ind30', patientId: 'p11', doctorId: 'd5', date: at(0, 7, 20), medication: 'Paracetamol 1 g', dose: '1 g', route: 'EV', frequency: 'c/8 h PRN', duration: 'Según dolor', status: 'activa' },
  { id: 'ind31', patientId: 'p11', doctorId: 'd5', date: at(0, 7, 20), medication: 'Sulfato ferroso 300 mg', dose: '300 mg', route: 'VO', frequency: 'c/24 h', duration: '30 días', status: 'activa' },
  { id: 'ind32', patientId: 'p12', doctorId: 'd2', date: at(0, 8, 15), medication: 'Paracetamol 500 mg', dose: '500 mg', route: 'VO', frequency: 'c/8 h', duration: '5 días', status: 'activa' },
  { id: 'ind33', patientId: 'p12', doctorId: 'd2', date: at(0, 8, 15), medication: 'Suero salino 0.9% 1000 mL', dose: '1000 mL', route: 'EV', frequency: 'c/24 h', duration: '48 h', status: 'activa' },
  { id: 'ind34', patientId: 'p5', doctorId: 'd4', date: at(-3, 19, 30), medication: 'Omeprazol 40 mg', dose: '40 mg', route: 'EV', frequency: 'c/24 h', duration: '7 días', status: 'suspendida', notes: 'Suspendida por ajuste de esquema' },
]

export function getAdmissionDayOffset(admittedAt: string) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const adm = parseDateKey(dateKey(admittedAt))
  return Math.max(0, Math.round((start.getTime() - adm.getTime()) / 86400000))
}

interface VitalBase {
  fc: number; fr: number; temp: number; spo2: number; paS: number; paD: number; pain: number; glucose?: number; weight?: number
}
interface VitalDelta {
  fc: number; fr: number; temp: number; spo2: number; paS: number; paD: number; pain: number; glucose?: number
}

const makeVitalSeries = (patientId: string, admissionId: string, base: VitalBase, delta: VitalDelta, by = 'Enf. Lucía Tapia'): VitalRecord[] => {
  const admission = demoAdmissions.find((a) => a.id === admissionId)
  const daysAgo = admission ? getAdmissionDayOffset(admission.admittedAt) : 3
  const startAgo = Math.min(daysAgo, 3)
  const records: VitalRecord[] = []
  for (let ago = startAgo; ago >= 0; ago--) {
    const t = startAgo === 0 ? 1 : (startAgo - ago) / startAgo
    const jitter = ago % 2 === 0 ? 0 : 0.15
    records.push({
      id: `v-${patientId}-${ago}`,
      patientId,
      date: at(-ago, 7 + (startAgo - ago), 30),
      pa: `${Math.round(base.paS + delta.paS * t + jitter * 4)}/${Math.round(base.paD + delta.paD * t)}`,
      fc: Math.round(base.fc + delta.fc * t + jitter * 3),
      fr: Math.round(base.fr + delta.fr * t),
      temp: Number((base.temp + delta.temp * t).toFixed(1)),
      spo2: Math.round(base.spo2 + delta.spo2 * t),
      pain: Math.max(0, Math.round(base.pain + delta.pain * t)),
      glucose: base.glucose !== undefined && delta.glucose !== undefined ? Math.round(base.glucose + delta.glucose * t) : base.glucose,
      weight: base.weight,
      by,
    })
  }
  return records
}

export const demoVitals: VitalRecord[] = [
  ...makeVitalSeries('p1', 'adm1', { fc: 96, fr: 24, temp: 36.8, spo2: 91, paS: 102, paD: 66, pain: 4, glucose: 158, weight: 74 }, { fc: -14, fr: -4, temp: -0.2, spo2: 3, paS: 24, paD: 12, pain: -2, glucose: -26 }),
  ...makeVitalSeries('p2', 'adm2', { fc: 98, fr: 26, temp: 38.4, spo2: 90, paS: 118, paD: 72, pain: 5, glucose: 112, weight: 68 }, { fc: -12, fr: -5, temp: -1.2, spo2: 4, paS: 6, paD: 6, pain: -3 }),
  ...makeVitalSeries('p3', 'adm3', { fc: 88, fr: 20, temp: 37.4, spo2: 97, paS: 110, paD: 68, pain: 6, weight: 67 }, { fc: -8, fr: -2, temp: -0.5, spo2: 1, paS: 6, paD: 6, pain: -3 }, 'Enf. Rosa Paredes'),
  ...makeVitalSeries('p4', 'adm4', { fc: 128, fr: 36, temp: 38.3, spo2: 95, paS: 92, paD: 58, pain: 3, weight: 21 }, { fc: -20, fr: -8, temp: -1.2, spo2: 2, paS: 6, paD: 4, pain: -2 }, 'Enf. Rosa Paredes'),
  ...makeVitalSeries('p5', 'adm5', { fc: 122, fr: 28, temp: 38.9, spo2: 88, paS: 84, paD: 48, pain: 7, glucose: 190, weight: 70 }, { fc: -10, fr: -4, temp: -0.8, spo2: 3, paS: 12, paD: 10, pain: -2, glucose: -26 }),
  ...makeVitalSeries('p6', 'adm6', { fc: 94, fr: 22, temp: 37.8, spo2: 95, paS: 118, paD: 74, pain: 7, weight: 81 }, { fc: -12, fr: -3, temp: -1.0, spo2: 2, paS: 4, paD: 4, pain: -3 }),
  ...makeVitalSeries('p7', 'adm7', { fc: 104, fr: 24, temp: 37.1, spo2: 97, paS: 106, paD: 68, pain: 3, glucose: 290, weight: 62 }, { fc: -16, fr: -4, temp: -0.4, spo2: 1, paS: 10, paD: 6, pain: -2, glucose: -134 }),
  ...makeVitalSeries('p8', 'adm8', { fc: 92, fr: 24, temp: 37.6, spo2: 93, paS: 158, paD: 88, pain: 2, glucose: 128, weight: 78 }, { fc: -8, fr: -4, temp: -0.5, spo2: 2, paS: -20, paD: -6, pain: -1, glucose: -10 }),
  ...makeVitalSeries('p9', 'adm9', { fc: 132, fr: 38, temp: 37.5, spo2: 91, paS: 98, paD: 62, pain: 3, weight: 24 }, { fc: -22, fr: -12, temp: -0.6, spo2: 4, paS: 6, paD: 4, pain: -2 }, 'Enf. Rosa Paredes'),
  ...makeVitalSeries('p10', 'adm10', { fc: 96, fr: 28, temp: 37.7, spo2: 89, paS: 128, paD: 76, pain: 4, glucose: 118, weight: 64 }, { fc: -12, fr: -6, temp: -0.9, spo2: 4, paS: -4, paD: 0, pain: -2 }),
  ...makeVitalSeries('p11', 'adm11', { fc: 92, fr: 22, temp: 37.3, spo2: 98, paS: 108, paD: 66, pain: 5, weight: 72 }, { fc: -8, fr: -3, temp: -0.5, spo2: 0, paS: 4, paD: 4, pain: -2 }, 'Enf. Rosa Paredes'),
  ...makeVitalSeries('p12', 'adm12', { fc: 100, fr: 22, temp: 38.6, spo2: 96, paS: 104, paD: 64, pain: 5, weight: 60 }, { fc: -12, fr: -3, temp: -1.2, spo2: 1, paS: 8, paD: 6, pain: -3 }),
]

export const demoMedAdministrations: MedAdministration[] = [
  { id: 'ma1', patientId: 'p1', medication: 'Furosemida 40 mg', dose: '40 mg', route: 'VO', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 12), status: 'administrado', nurse: 'Enf. Lucía Tapia', lot: 'FUR-2602' },
  { id: 'ma2', patientId: 'p1', medication: 'Enalapril 10 mg', dose: '10 mg', route: 'VO', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 14), status: 'administrado', nurse: 'Enf. Lucía Tapia', lot: 'ENA-2601' },
  { id: 'ma3', patientId: 'p1', medication: 'Enalapril 10 mg', dose: '10 mg', route: 'VO', scheduledAt: at(0, 20, 0), status: 'pendiente', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma4', patientId: 'p2', medication: 'Ceftriaxona 1 g', dose: '1 g', route: 'EV', scheduledAt: at(0, 10, 0), status: 'pendiente', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma5', patientId: 'p2', medication: 'Salbutamol inhalador', dose: '2 puff', route: 'Inhalatoria', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 20), status: 'administrado', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma6', patientId: 'p3', medication: 'Ketoprofeno 100 mg', dose: '100 mg', route: 'EV', scheduledAt: at(0, 10, 0), status: 'pendiente', nurse: 'Enf. Rosa Paredes' },
  { id: 'ma7', patientId: 'p3', medication: 'Omeprazol 20 mg', dose: '20 mg', route: 'VO', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 5), status: 'administrado', nurse: 'Enf. Rosa Paredes' },
  { id: 'ma8', patientId: 'p4', medication: 'Zinc 20 mg', dose: '20 mg', route: 'VO', scheduledAt: at(0, 9, 0), administeredAt: at(0, 9, 5), status: 'administrado', nurse: 'Enf. Rosa Paredes' },
  { id: 'ma9', patientId: 'p4', medication: 'Sales de rehidratación oral', dose: '50 mL', route: 'VO', scheduledAt: at(0, 11, 0), status: 'pendiente', nurse: 'Enf. Rosa Paredes' },
  { id: 'ma10', patientId: 'p5', medication: 'Meropenem 1 g', dose: '1 g', route: 'EV', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 3), status: 'administrado', nurse: 'Enf. Lucía Tapia', lot: 'MER-2602' },
  { id: 'ma11', patientId: 'p5', medication: 'Vancomicina 1 g', dose: '1 g', route: 'EV', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 4), status: 'administrado', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma12', patientId: 'p5', medication: 'Norepinefrina', dose: '0.12 mcg/kg/min', route: 'EV infusión', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 0), status: 'administrado', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma13', patientId: 'p5', medication: 'Vancomicina 1 g', dose: '1 g', route: 'EV', scheduledAt: at(0, 20, 0), status: 'pendiente', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma14', patientId: 'p6', medication: 'Enoxaparina 40 mg', dose: '40 mg', route: 'SC', scheduledAt: at(0, 9, 0), administeredAt: at(0, 9, 10), status: 'administrado', nurse: 'Enf. Rosa Paredes' },
  { id: 'ma15', patientId: 'p6', medication: 'Paracetamol 1 g', dose: '1 g', route: 'EV', scheduledAt: at(0, 10, 0), status: 'pendiente', nurse: 'Enf. Rosa Paredes' },
  { id: 'ma16', patientId: 'p7', medication: 'Insulina glargina', dose: '18 UI', route: 'SC', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 15), status: 'administrado', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma17', patientId: 'p7', medication: 'Insulina lispro', dose: '6 UI', route: 'SC', scheduledAt: at(0, 12, 0), status: 'pendiente', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma18', patientId: 'p8', medication: 'Clopidogrel 75 mg', dose: '75 mg', route: 'VO', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 10), status: 'administrado', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma19', patientId: 'p8', medication: 'Enoxaparina 40 mg', dose: '40 mg', route: 'SC', scheduledAt: at(0, 9, 0), administeredAt: at(0, 9, 8), status: 'administrado', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma20', patientId: 'p8', medication: 'Atorvastatina 40 mg', dose: '40 mg', route: 'VO', scheduledAt: at(0, 20, 0), status: 'pendiente', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma21', patientId: 'p9', medication: 'Salbutamol nebulizado', dose: '2.5 mg', route: 'Nebulización', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 18), status: 'administrado', nurse: 'Enf. Rosa Paredes' },
  { id: 'ma22', patientId: 'p9', medication: 'Budesonida nebulizada', dose: '0.5 mg', route: 'Nebulización', scheduledAt: at(0, 10, 0), status: 'pendiente', nurse: 'Enf. Rosa Paredes' },
  { id: 'ma23', patientId: 'p10', medication: 'Prednisona 40 mg', dose: '40 mg', route: 'VO', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 8), status: 'administrado', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma24', patientId: 'p10', medication: 'Salbutamol/ipratropio', dose: '1 nebulización', route: 'Nebulización', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 12), status: 'administrado', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma25', patientId: 'p10', medication: 'Azitromicina 500 mg', dose: '500 mg', route: 'VO', scheduledAt: at(0, 10, 0), status: 'pendiente', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma26', patientId: 'p12', medication: 'Paracetamol 500 mg', dose: '500 mg', route: 'VO', scheduledAt: at(0, 8, 0), administeredAt: at(0, 8, 6), status: 'administrado', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma27', patientId: 'p12', medication: 'Suero salino 0.9% 1000 mL', dose: '1000 mL', route: 'EV', scheduledAt: at(0, 8, 0), status: 'omitido', nurse: 'Enf. Lucía Tapia' },
  { id: 'ma28', patientId: 'p11', medication: 'Sulfato ferroso 300 mg', dose: '300 mg', route: 'VO', scheduledAt: at(0, 10, 0), status: 'pendiente', nurse: 'Enf. Rosa Paredes' },
]

export const demoNursingNotes: NursingNote[] = [
  { id: 'nn1', patientId: 'p5', date: at(0, 7, 10), shift: 'Mañana', category: 'Observación', nurse: 'Enf. Lucía Tapia', note: 'Paciente en UCI, sedorrelajada bajo ventilación mecánica. PAM 62 mmHg con norepinefrina. Diuresis 15 mL/h. Se realiza aseo de cavidad oral y cambios de posición.' },
  { id: 'nn2', patientId: 'p1', date: at(0, 7, 20), shift: 'Mañana', category: 'Evolución', nurse: 'Enf. Lucía Tapia', note: 'Paciente en regular estado general, colaboradora. Se administra medicación según indicaciones. Balance hídrico de turno: ingresos 480 mL, egresos 720 mL.' },
  { id: 'nn3', patientId: 'p8', date: at(0, 7, 25), shift: 'Mañana', category: 'Procedimiento', nurse: 'Enf. Lucía Tapia', note: 'Se realiza cambio de sonda nasogástrica y verificación de posición. Tolerancia a dieta enteral en infusión continua. Se mantiene cabecera a 30°.' },
  { id: 'nn4', patientId: 'p3', date: at(0, 8, 10), shift: 'Mañana', category: 'Evolución', nurse: 'Enf. Rosa Paredes', note: 'Paciente deambula acompañada al baño. Herida operatoria limpia, se realiza curación seca. Refiere dolor 3/10. Se retira sonda vesical sin complicaciones.' },
  { id: 'nn5', patientId: 'p4', date: at(0, 8, 35), shift: 'Mañana', category: 'Educación', nurse: 'Enf. Rosa Paredes', note: 'Se refuerza a la madre la preparación del suero oral y signos de alarma (llanto sin lágrimas, boca seca, menor diuresis). Madre comprende y repite indicaciones.' },
  { id: 'nn6', patientId: 'p9', date: at(0, 8, 45), shift: 'Mañana', category: 'Procedimiento', nurse: 'Enf. Rosa Paredes', note: 'Se administra nebulización con salbutamol 2.5 mg según indicación. Paciente tolera procedimiento, SpO2 95% posterior. Se explica técnica de inhalador a la madre.' },
  { id: 'nn7', patientId: 'p2', date: at(-1, 21, 15), shift: 'Noche', category: 'Observación', nurse: 'Enf. Carlos Muñoz', note: 'Paciente descansa en posición semi-Fowler. Presenta tos productiva en dos oportunidades. Se administra paracetamol por dolor leve. Signos vitales estables.' },
  { id: 'nn8', patientId: 'p10', date: at(0, 6, 50), shift: 'Mañana', category: 'Evolución', nurse: 'Enf. Lucía Tapia', note: 'Paciente refiere mejoría de la disnea. Se administra nebulización y prednisona según indicación. SpO2 93% con cánula nasal a 2 L/min.' },
  { id: 'nn9', patientId: 'p11', date: at(0, 7, 0), shift: 'Mañana', category: 'Educación', nurse: 'Enf. Rosa Paredes', note: 'Se brinda consejería en lactancia materna exclusiva y cuidados del recién nacido. Paciente realiza prendida adecuada, sin dolor. Loquios fisiológicos.' },
  { id: 'nn10', patientId: 'p12', date: at(0, 7, 45), shift: 'Mañana', category: 'Observación', nurse: 'Enf. Lucía Tapia', note: 'Paciente afebril, refiere cefalea leve. Se controla temperatura cada 4 horas y se vigilan signos de alarma de dengue. Buena ingesta de líquidos.' },
]

const labTests = (items: [string, string, string, string, LabOrder['tests'][number]['flag']][]): LabOrder['tests'] =>
  items.map(([name, result, unit, reference, flag], index) => ({ id: `lt-${index}-${name.slice(0, 4)}`, name, result, unit, reference, flag }))

const pendingTests = (names: string[]): LabOrder['tests'] =>
  names.map((name, index) => ({ id: `lt-p-${index}-${name.slice(0, 4)}`, name, result: '', unit: '', reference: 'Pendiente de procesamiento', flag: 'pendiente' }))

export const demoLabOrders: LabOrder[] = [
  {
    id: 'lab1', code: 'LAB-0041', patientId: 'p1', doctorId: 'd1', date: at(0, 7, 50), priority: 'Rutinario', status: 'publicado',
    sampleType: 'Suero / Sangre total', sampleId: 'M-0412', collectedAt: at(0, 8, 5), processingAt: at(0, 8, 25), validatingAt: at(0, 8, 50), publishedAt: at(0, 9, 5), validatedBy: 'BQ. Sandra Lévano',
    tests: labTests([
      ['Hemoglobina', '11.8', 'g/dL', '12.0 – 16.0', 'bajo'],
      ['Leucocitos', '8,200', '/µL', '4,000 – 11,000', 'normal'],
      ['Creatinina', '1.38', 'mg/dL', '0.50 – 1.10', 'alto'],
      ['Sodio', '138', 'mmol/L', '135 – 145', 'normal'],
      ['Potasio', '4.6', 'mmol/L', '3.5 – 5.1', 'normal'],
      ['NT-proBNP', '1,240', 'pg/mL', '< 125', 'alto'],
    ]),
    observations: 'Función renal levemente deteriorada respecto a basal. Correlacionar con diuresis y respuesta a diurético.',
  },
  {
    id: 'lab2', code: 'LAB-0042', patientId: 'p5', doctorId: 'd4', date: at(0, 6, 40), priority: 'Urgente', status: 'validando',
    sampleType: 'Suero / Plasma', sampleId: 'M-0413', collectedAt: at(0, 6, 55), processingAt: at(0, 7, 10), validatingAt: at(0, 7, 45),
    tests: labTests([
      ['Hemoglobina', '10.2', 'g/dL', '12.0 – 16.0', 'bajo'],
      ['Leucocitos', '19,400', '/µL', '4,000 – 11,000', 'alto'],
      ['Proteína C reactiva', '186', 'mg/L', '< 5', 'alto'],
      ['Procalcitonina', '12.4', 'ng/mL', '< 0.5', 'crítico'],
      ['Bilirrubina total', '4.8', 'mg/dL', '< 1.2', 'alto'],
      ['Lactato', '4.2', 'mmol/L', '0.5 – 2.0', 'crítico'],
    ]),
    observations: 'Resultados críticos comunicados telefónicamente al médico tratante a las 07:52 h.',
  },
  {
    id: 'lab3', code: 'LAB-0043', patientId: 'p2', doctorId: 'd2', date: at(0, 8, 0), priority: 'Rutinario', status: 'procesando',
    sampleType: 'Sangre total / Suero', sampleId: 'M-0414', collectedAt: at(0, 8, 20), processingAt: at(0, 8, 40),
    tests: pendingTests(['Hemograma completo', 'Proteína C reactiva']),
  },
  {
    id: 'lab4', code: 'LAB-0044', patientId: 'p10', doctorId: 'd2', date: at(0, 7, 30), priority: 'Rutinario', status: 'muestra',
    sampleType: 'Sangre arterial', sampleId: 'M-0415', collectedAt: at(0, 8, 35),
    tests: pendingTests(['Hemograma completo', 'Gasometría arterial']),
  },
  {
    id: 'lab5', code: 'LAB-0045', patientId: 'p14', doctorId: 'd7', date: at(-1, 11, 15), priority: 'Rutinario', status: 'publicado',
    sampleType: 'Suero', sampleId: 'M-0409', collectedAt: at(-1, 11, 30), processingAt: at(-1, 11, 50), validatingAt: at(-1, 15, 40), publishedAt: at(-1, 16, 20), validatedBy: 'BQ. Sandra Lévano',
    tests: labTests([
      ['Colesterol total', '248', 'mg/dL', '< 200', 'alto'],
      ['Colesterol LDL', '162', 'mg/dL', '< 130', 'alto'],
      ['Colesterol HDL', '38', 'mg/dL', '> 40', 'bajo'],
      ['Triglicéridos', '210', 'mg/dL', '< 150', 'alto'],
      ['Glucosa en ayunas', '108', 'mg/dL', '70 – 100', 'alto'],
      ['Hemoglobina glicosilada', '6.1', '%', '4.0 – 5.6', 'alto'],
    ]),
    observations: 'Perfil lipídico aterogénico. Se sugiere evaluación por Endocrinología y plan nutricional.',
  },
  {
    id: 'lab6', code: 'LAB-0046', patientId: 'p15', doctorId: 'd5', date: at(0, 8, 35), priority: 'Rutinario', status: 'solicitado',
    sampleType: 'Sangre total / Suero',
    tests: pendingTests(['Hemograma completo', 'Ferritina sérica']),
  },
  {
    id: 'lab7', code: 'LAB-0047', patientId: 'p7', doctorId: 'd7', date: at(0, 7, 0), priority: 'Urgente', status: 'procesando',
    sampleType: 'Suero / Sangre venosa', sampleId: 'M-0416', collectedAt: at(0, 7, 15), processingAt: at(0, 7, 35),
    tests: pendingTests(['Glucosa', 'Creatinina', 'Sodio', 'Potasio', 'Gasometría venosa']),
    observations: 'Paciente en transición a insulina basal-bolo.',
  },
  {
    id: 'lab8', code: 'LAB-0039', patientId: 'p13', doctorId: 'd4', date: at(-14, 8, 0), priority: 'Rutinario', status: 'publicado',
    sampleType: 'Sangre total / Suero', sampleId: 'M-0388', collectedAt: at(-14, 8, 15), processingAt: at(-14, 8, 35), validatingAt: at(-14, 11, 30), publishedAt: at(-14, 12, 0), validatedBy: 'BQ. Sandra Lévano',
    tests: labTests([
      ['Hemoglobina', '12.6', 'g/dL', '12.0 – 16.0', 'normal'],
      ['Leucocitos', '7,100', '/µL', '4,000 – 11,000', 'normal'],
      ['ALT (TGP)', '28', 'U/L', '< 35', 'normal'],
      ['AST (TGO)', '24', 'U/L', '< 35', 'normal'],
      ['Bilirrubina total', '0.8', 'mg/dL', '< 1.2', 'normal'],
    ]),
  },
  {
    id: 'lab9', code: 'LAB-0048', patientId: 'p8', doctorId: 'd8', date: at(-1, 8, 10), priority: 'Urgente', status: 'muestra',
    sampleType: 'Suero / Sangre total', sampleId: 'M-0417', collectedAt: at(0, 8, 45),
    tests: pendingTests(['Perfil lipídico', 'Hemoglobina glicosilada', 'Hemograma completo']),
  },
  {
    id: 'lab10', code: 'LAB-0049', patientId: 'p12', doctorId: 'd2', date: at(0, 7, 40), priority: 'Rutinario', status: 'validando',
    sampleType: 'Sangre total', sampleId: 'M-0418', collectedAt: at(0, 7, 55), processingAt: at(0, 8, 10), validatingAt: at(0, 8, 35),
    tests: labTests([
      ['Plaquetas', '118,000', '/µL', '150,000 – 450,000', 'bajo'],
      ['Hematocrito', '39.0', '%', '36.0 – 46.0', 'normal'],
      ['Leucocitos', '3,900', '/µL', '4,000 – 11,000', 'bajo'],
    ]),
    observations: 'Control evolutivo de dengue. Correlacionar con curva térmica.',
  },
]

interface ApptOptions {
  channel?: Appointment['channel']
  reminderSent?: boolean
}

const appt = (
  id: string, patientId: string, doctorId: string, dayOffset: number, time: string, durationMin: number,
  reason: string, status: Appointment['status'], opts: ApptOptions = {},
): Appointment => {
  const doctor = demoDoctors.find((item) => item.id === doctorId)!
  const [hour, minute] = time.split(':').map(Number)
  const isHere = status === 'en_espera' || status === 'atendida'
  return {
    id, patientId, doctorId, specialty: doctor.specialty, date: offsetDate(dayOffset), time, durationMin, reason, status,
    channel: opts.channel ?? 'Presencial',
    reminderSent: opts.reminderSent ?? dayOffset >= 0,
    createdAt: at(Math.min(dayOffset - 2, -1), 9, 0),
    checkedInAt: isHere ? at(dayOffset, hour, Math.max(0, minute - 12)) : undefined,
    attendedAt: status === 'atendida' ? at(dayOffset, hour, minute + 14) : undefined,
  }
}

export const demoAppointments: Appointment[] = [
  appt('ap1', 'p14', 'd7', 0, '08:00', 30, 'Control de resultados de laboratorio', 'atendida'),
  appt('ap2', 'p15', 'd5', 0, '08:30', 30, 'Control prenatal · 28 semanas', 'atendida'),
  appt('ap3', 'p16', 'd6', 0, '09:00', 30, 'Retiro de puntos y control postoperatorio', 'en_espera'),
  appt('ap4', 'p13', 'd4', 0, '09:30', 30, 'Control postoperatorio de colecistectomía', 'confirmada'),
  appt('ap5', 'p17', 'd9', 0, '10:00', 40, 'Primera consulta nutricional', 'confirmada'),
  appt('ap6', 'p18', 'd1', 0, '10:30', 30, 'Evaluación por palpitaciones', 'confirmada'),
  appt('ap7', 'p19', 'd2', 0, '11:00', 30, 'Chequeo preventivo anual', 'confirmada'),
  appt('ap8', 'p20', 'd10', 0, '11:30', 30, 'Visión borrosa y ardor ocular', 'programada'),
  appt('ap9', 'p14', 'd2', 0, '12:30', 20, 'Revisión de indicaciones', 'cancelada'),
  appt('ap10', 'p21', 'd3', 0, '14:30', 30, 'Control de niño sano', 'confirmada'),
  appt('ap11', 'p19', 'd5', 0, '15:30', 30, 'Control ginecológico anual', 'programada'),
  appt('ap12', 'p20', 'd8', 0, '16:00', 30, 'Evaluación por cefalea recurrente', 'confirmada'),
  appt('ap13', 'p18', 'd2', 0, '07:30', 25, 'Control de hipertensión arterial', 'atendida'),
  appt('ap14', 'p18', 'd10', -1, '09:00', 30, 'Evaluación de agudeza visual', 'atendida'),
  appt('ap15', 'p19', 'd7', -1, '10:30', 30, 'Evaluación de función tiroidea', 'atendida'),
  appt('ap16', 'p20', 'd4', -1, '12:00', 30, 'Evaluación por dolor abdominal', 'no_asistió'),
  appt('ap17', 'p17', 'd9', -1, '16:00', 40, 'Consulta nutricional inicial', 'atendida'),
  appt('ap18', 'p21', 'd3', -1, '17:00', 30, 'Control de niño sano', 'cancelada'),
  appt('ap19', 'p15', 'd5', -2, '09:30', 30, 'Control prenatal · 26 semanas', 'atendida'),
  appt('ap20', 'p14', 'd7', -3, '10:20', 30, 'Consulta por Endocrinología', 'atendida'),
  appt('ap21', 'p13', 'd4', -5, '11:00', 30, 'Control postoperatorio', 'atendida'),
  appt('ap22', 'p19', 'd5', -7, '16:00', 30, 'Control ginecológico', 'atendida'),
  appt('ap23', 'p18', 'd1', 1, '08:30', 30, 'Control de presión arterial', 'confirmada'),
  appt('ap24', 'p21', 'd3', 1, '09:30', 30, 'Control de niño sano', 'confirmada'),
  appt('ap25', 'p17', 'd8', 1, '10:30', 30, 'Cefalea recurrente', 'programada'),
  appt('ap26', 'p15', 'd5', 1, '15:00', 40, 'Ecografía obstétrica 3D/4D', 'confirmada'),
  appt('ap27', 'p19', 'd2', 2, '09:00', 30, 'Revisión de resultados de análisis', 'programada'),
  appt('ap28', 'p16', 'd6', 2, '10:30', 30, 'Inicio de terapia física', 'confirmada'),
  appt('ap29', 'p20', 'd7', 3, '08:30', 30, 'Evaluación de tiroides', 'confirmada'),
  appt('ap30', 'p17', 'd10', 3, '11:00', 30, 'Evaluación por uso de lentes de contacto', 'programada'),
  appt('ap31', 'p13', 'd2', 4, '09:00', 30, 'Control de presión arterial', 'programada'),
  appt('ap32', 'p21', 'd3', 4, '15:00', 30, 'Control de asma', 'reprogramada'),
  appt('ap33', 'p15', 'd5', 5, '10:00', 30, 'Control prenatal · 30 semanas', 'confirmada'),
  appt('ap34', 'p18', 'd1', 6, '16:30', 40, 'Prueba de esfuerzo', 'programada'),
  appt('ap35', 'p19', 'd9', 8, '09:00', 40, 'Seguimiento nutricional', 'programada'),
  appt('ap36', 'p14', 'd7', 10, '10:00', 30, 'Control de dislipidemia', 'programada'),
  appt('ap37', 'p17', 'd5', 12, '11:30', 30, 'Control ginecológico', 'programada'),
]

export const demoPrescriptions: Prescription[] = [
  {
    id: 'rx1', code: 'RX-00841', patientId: 'p14', doctorId: 'd7', date: at(-3, 10, 35), status: 'pendiente', origin: 'Consulta externa',
    notes: 'Tomar con alimentos. Control en 8 semanas.',
    items: [
      { id: 'rxi1', medication: 'Atorvastatina 20 mg', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/24 h', duration: '30 días', quantity: 30 },
      { id: 'rxi2', medication: 'Metformina 850 mg', presentation: 'Tableta recubierta', dose: '1 tableta', frequency: 'c/12 h', duration: '30 días', quantity: 60 },
    ],
  },
  {
    id: 'rx2', code: 'RX-00842', patientId: 'p16', doctorId: 'd6', date: at(0, 8, 30), status: 'pendiente', origin: 'Consulta externa',
    notes: 'Ibuprofeno solo si dolor; no exceder 7 días.',
    items: [
      { id: 'rxi3', medication: 'Ibuprofeno 400 mg', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/8 h', duration: '7 días', quantity: 21 },
      { id: 'rxi4', medication: 'Omeprazol 20 mg', presentation: 'Cápsula', dose: '1 cápsula', frequency: 'c/24 h', duration: '7 días', quantity: 7 },
    ],
  },
  {
    id: 'rx3', code: 'RX-00843', patientId: 'p3', doctorId: 'd5', date: at(0, 9, 15), status: 'pendiente', origin: 'Hospitalización',
    notes: 'Continuar con suplemento de hierro durante 30 días.',
    items: [
      { id: 'rxi5', medication: 'Sulfato ferroso 300 mg', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/24 h', duration: '30 días', quantity: 30 },
      { id: 'rxi6', medication: 'Paracetamol 500 mg', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/8 h PRN', duration: '5 días', quantity: 12 },
    ],
  },
  {
    id: 'rx4', code: 'RX-00838', patientId: 'p1', doctorId: 'd1', date: at(-4, 10, 50), status: 'dispensada', origin: 'Hospitalización',
    items: [
      { id: 'rxi7', medication: 'Furosemida 40 mg', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/24 h', duration: '10 días', quantity: 10 },
      { id: 'rxi8', medication: 'Enalapril 10 mg', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/12 h', duration: '10 días', quantity: 20 },
    ],
  },
  {
    id: 'rx5', code: 'RX-00833', patientId: 'p13', doctorId: 'd4', date: at(-14, 11, 10), status: 'dispensada', origin: 'Alta hospitalaria',
    notes: 'Dieta hipolipídica. Control por consultorio en 7 días.',
    items: [
      { id: 'rxi9', medication: 'Paracetamol 500 mg', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/8 h PRN', duration: '7 días', quantity: 20 },
      { id: 'rxi10', medication: 'Omeprazol 20 mg', presentation: 'Cápsula', dose: '1 cápsula', frequency: 'c/24 h', duration: '14 días', quantity: 14 },
    ],
  },
  {
    id: 'rx6', code: 'RX-00840', patientId: 'p10', doctorId: 'd2', date: at(-1, 9, 10), status: 'parcial', origin: 'Hospitalización',
    notes: 'Pendiente de stock: salbutamol inhalador.',
    items: [
      { id: 'rxi11', medication: 'Prednisona 20 mg', presentation: 'Tableta', dose: '2 tabletas', frequency: 'c/24 h', duration: '5 días', quantity: 10 },
      { id: 'rxi12', medication: 'Salbutamol inhalador 100 mcg', presentation: 'Inhalador 200 dosis', dose: '2 puff', frequency: 'c/8 h PRN', duration: '30 días', quantity: 1 },
    ],
  },
  {
    id: 'rx7', code: 'RX-00830', patientId: 'p15', doctorId: 'd5', date: at(-5, 11, 20), status: 'dispensada', origin: 'Consulta externa',
    items: [
      { id: 'rxi13', medication: 'Sulfato ferroso 300 mg', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/24 h', duration: '30 días', quantity: 30 },
      { id: 'rxi14', medication: 'Ácido fólico 5 mg', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/24 h', duration: '30 días', quantity: 30 },
    ],
  },
  {
    id: 'rx8', code: 'RX-00844', patientId: 'p9', doctorId: 'd3', date: at(0, 8, 55), status: 'pendiente', origin: 'Hospitalización',
    notes: 'Para continuar tratamiento al alta.',
    items: [
      { id: 'rxi15', medication: 'Salbutamol inhalador 100 mcg', presentation: 'Inhalador 200 dosis', dose: '2 puff', frequency: 'c/8 h PRN', duration: '30 días', quantity: 1 },
      { id: 'rxi16', medication: 'Prednisona 20 mg', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/24 h', duration: '5 días', quantity: 5 },
    ],
  },
]
