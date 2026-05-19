import { Routes, Route } from 'react-router-dom'
import MainLayout from './components/layout/MainLayout'
import LandingPage from './pages/LandingPage'
import MutualFundsPage from './pages/MutualFundsPage'
import ComparePage from './pages/ComparePage'
import StocksPage from './pages/StocksPage'
import GoldPage from './pages/GoldPage'
import ETFsPage from './pages/ETFsPage'
import FundDetailPage from './pages/FundDetailPage'
import LoginPage from './pages/LoginPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route element={<MainLayout />}>
        <Route path="/mutual-funds" element={<MutualFundsPage />} />
        <Route path="/mutual-funds/compare" element={<ComparePage />} />
        <Route path="/mutual-funds/:id" element={<FundDetailPage />} />
        <Route path="/stocks" element={<StocksPage />} />
        <Route path="/gold" element={<GoldPage />} />
        <Route path="/etfs" element={<ETFsPage />} />
      </Route>
      <Route path="/login" element={<LoginPage />} />
    </Routes>
  )
}

export default App
