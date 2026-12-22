import { Routes, Route } from 'react-router-dom';
import Overview from './pages/Overview';
import Testing from './pages/Testing';
import Experiments from './pages/Experiments';
import Results from './pages/Results';
import NotFound from './pages/NotFound';
import DashboardLayout from './layouts/DashboardLayout';

function App() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path='/' element={<Overview />} />
        <Route path='/testing' element={<Testing />} />
        <Route path='/experiments' element={<Experiments />} />
        <Route path='/results' element={<Results />} />
        <Route path='*' element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App