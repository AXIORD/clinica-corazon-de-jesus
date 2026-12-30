import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ClinicProvider } from './store/ClinicContext'
import { AppShell } from './components/layout/AppShell'
import { Dashboard } from './pages/Dashboard'
import { Hospitalization } from './pages/Hospitalization'
import { Evolutions } from './pages/Evolutions'
import { Nursing } from './pages/Nursing'
import { Patients } from './pages/Patients'
import { PatientDetail } from './pages/PatientDetail'
import { Agenda } from './pages/Agenda'
import { Laboratory } from './pages/Laboratory'
import { Pharmacy } from './pages/Pharmacy'
import { Accounts } from './pages/Accounts'
import { Discharges } from './pages/Discharges'
import { Reminders } from './pages/Reminders'
import { Flows } from './pages/Flows'
import { Emergency } from './pages/Emergency'
import { Cash } from './pages/Cash'
import { Audit } from './pages/Audit'
import Landing from './pages/Landing'

export default function App() {
  return (
    <ClinicProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/landing" element={<Landing />} />
          <Route element={<AppShell />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/hospitalizacion" element={<Hospitalization />} />
            <Route path="/emergencia" element={<Emergency />} />
            <Route path="/evoluciones" element={<Evolutions />} />
            <Route path="/enfermeria" element={<Nursing />} />
            <Route path="/historias" element={<Patients />} />
            <Route path="/historias/:id" element={<PatientDetail />} />
            <Route path="/agenda" element={<Agenda />} />
            <Route path="/laboratorio" element={<Laboratory />} />
            <Route path="/farmacia" element={<Pharmacy />} />
            <Route path="/cuentas" element={<Accounts />} />
            <Route path="/caja" element={<Cash />} />
            <Route path="/altas" element={<Discharges />} />
            <Route path="/recordatorios" element={<Reminders />} />
            <Route path="/flujos" element={<Flows />} />
            <Route path="/auditoria" element={<Audit />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ClinicProvider>
  )
}
