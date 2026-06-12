import { Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import Login from './components/Login'
import Layout from './components/Layout'
import CommandCenter from './pages/CommandCenter'
import Pipeline from './pages/Pipeline'
import Grants from './pages/Grants'
import Contacts from './pages/Contacts'

export default function App() {
  const { user } = useAuth()
  if (!user) return <Login />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<CommandCenter />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="grants" element={<Grants />} />
        <Route path="contacts" element={<Contacts />} />
        <Route path="*" element={<CommandCenter />} />
      </Route>
    </Routes>
  )
}
