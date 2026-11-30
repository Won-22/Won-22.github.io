import { NavLink, Route, Routes } from 'react-router-dom';
import HealthBanner from './components/HealthBanner';
import ApplicationsPage from './pages/ApplicationsPage';
import ApplicationDetailPage from './pages/ApplicationDetailPage';
import StoryPage from './pages/StoryPage';
import { confirmLeave } from './unsavedChanges';

const guard = (e: React.MouseEvent) => { if (!confirmLeave()) e.preventDefault(); };

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <strong>자소서 초안</strong>
        <nav>
          <NavLink to="/" end onClick={guard}>지원서</NavLink>
          <NavLink to="/story" onClick={guard}>내 이야기</NavLink>
        </nav>
      </header>
      <HealthBanner />
      <main>
        <Routes>
          <Route path="/" element={<ApplicationsPage />} />
          <Route path="/story" element={<StoryPage />} />
          <Route path="/applications/:id" element={<ApplicationDetailPage />} />
        </Routes>
      </main>
    </div>
  );
}
