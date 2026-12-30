export interface LabCatalogTest {
  name: string
  unit: string
  reference: string
  group: string
}

export const labCatalog: LabCatalogTest[] = [
  { group: 'Hematología', name: 'Hemograma completo', unit: '', reference: 'Leucocitos 4,000–11,000/µL · Hb 12.0–16.0 g/dL · Plaquetas 150–450 mil/µL' },
  { group: 'Hematología', name: 'Hemoglobina', unit: 'g/dL', reference: '12.0 – 16.0' },
  { group: 'Hematología', name: 'Hematocrito', unit: '%', reference: '36.0 – 46.0' },
  { group: 'Hematología', name: 'Leucocitos', unit: '/µL', reference: '4,000 – 11,000' },
  { group: 'Hematología', name: 'Plaquetas', unit: '/µL', reference: '150,000 – 450,000' },
  { group: 'Bioquímica', name: 'Glucosa', unit: 'mg/dL', reference: '70 – 100' },
  { group: 'Bioquímica', name: 'Creatinina', unit: 'mg/dL', reference: '0.50 – 1.10' },
  { group: 'Bioquímica', name: 'Urea', unit: 'mg/dL', reference: '15 – 45' },
  { group: 'Bioquímica', name: 'Ácido úrico', unit: 'mg/dL', reference: '3.5 – 7.2' },
  { group: 'Bioquímica', name: 'Perfil lipídico', unit: 'mg/dL', reference: 'Colesterol total < 200 · LDL < 130 · HDL > 40 · Triglicéridos < 150' },
  { group: 'Bioquímica', name: 'Hemoglobina glicosilada', unit: '%', reference: '4.0 – 5.6' },
  { group: 'Hepático', name: 'ALT (TGP)', unit: 'U/L', reference: '< 35' },
  { group: 'Hepático', name: 'AST (TGO)', unit: 'U/L', reference: '< 35' },
  { group: 'Hepático', name: 'Bilirrubina total', unit: 'mg/dL', reference: '< 1.2' },
  { group: 'Hepático', name: 'Fosfatasa alcalina', unit: 'U/L', reference: '40 – 129' },
  { group: 'Electrolitos y gases', name: 'Sodio', unit: 'mmol/L', reference: '135 – 145' },
  { group: 'Electrolitos y gases', name: 'Potasio', unit: 'mmol/L', reference: '3.5 – 5.1' },
  { group: 'Electrolitos y gases', name: 'Cloro', unit: 'mmol/L', reference: '98 – 107' },
  { group: 'Electrolitos y gases', name: 'Gasometría arterial', unit: '', reference: 'pH 7.35–7.45 · pCO2 35–45 · pO2 80–100 · HCO3 22–26' },
  { group: 'Electrolitos y gases', name: 'Gasometría venosa', unit: '', reference: 'pH 7.31–7.41 · HCO3 22–28' },
  { group: 'Inflamación y endocrino', name: 'Proteína C reactiva', unit: 'mg/L', reference: '< 5' },
  { group: 'Inflamación y endocrino', name: 'Procalcitonina', unit: 'ng/mL', reference: '< 0.5' },
  { group: 'Inflamación y endocrino', name: 'Ferritina sérica', unit: 'ng/mL', reference: '15 – 150' },
  { group: 'Inflamación y endocrino', name: 'TSH', unit: 'µUI/mL', reference: '0.4 – 4.0' },
  { group: 'Inflamación y endocrino', name: 'T4 libre', unit: 'ng/dL', reference: '0.8 – 1.8' },
  { group: 'Orina', name: 'Examen completo de orina', unit: '', reference: 'Color ámbar · pH 5.0–7.0 · Densidad 1.005–1.030 · Sin leucocitos ni nitritos' },
]

export const labCatalogGroups = Array.from(new Set(labCatalog.map((t) => t.group)))

export const findCatalogTest = (name: string) => labCatalog.find((t) => t.name.toLowerCase() === name.toLowerCase())

export const sampleTypes = ['Suero', 'Sangre total', 'Plasma', 'Suero / Sangre total', 'Orina', 'Hisopado', 'Sangre arterial']
