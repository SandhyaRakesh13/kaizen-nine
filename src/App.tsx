import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import AccountPage from './pages/AccountPage'
import ChartPage from './pages/ChartPage'
import Dashboard from './pages/Dashboard'
import HowItWorks from './pages/HowItWorks'
import InstallPage from './pages/InstallPage'
import Today from './pages/Today'
import NewGoal from './pages/NewGoal'
import PrintPage from './pages/PrintPage'
import SharedChart from './pages/SharedChart'

export default function App() {
  return (
    <Routes>
      <Route path="/goal/:id/print" element={<PrintPage />} />
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="new" element={<NewGoal />} />
        <Route path="goal/:id/*" element={<ChartPage />} />
        <Route path="today" element={<Today />} />
        <Route path="install" element={<InstallPage />} />
        <Route path="how-it-works" element={<HowItWorks />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="s/:shareId" element={<SharedChart />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  )
}
