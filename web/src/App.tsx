import { Route, Routes } from 'react-router-dom';
import { SiteTheme } from './components/SiteTheme';
import { SoundBridge } from './components/SoundBridge';
import { ScrollProgress } from './components/Motion';
import { ExperienceAdmin } from './pages/admin/ExperienceAdmin';
import { PublicLayout } from './components/Layout';
import { CommandPalette } from './components/CommandPalette';
import { HomePage } from './pages/HomePage';
import { ProjectPage } from './pages/ProjectPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { LoginPage } from './pages/admin/LoginPage';
import { AdminShell, RequireAuth } from './pages/admin/AdminRoot';
import { ProjectsAdmin } from './pages/admin/ProjectsAdmin';
import { ProjectEditor } from './pages/admin/ProjectEditor';
import { ImagesAdmin } from './pages/admin/ImagesAdmin';
import { SiteAdmin } from './pages/admin/SiteAdmin';

export default function App() {
  return (
    <>
      <SiteTheme />
      <SoundBridge />
      <ScrollProgress />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="projects/:slug" element={<ProjectPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="admin/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AdminShell />}>
            <Route path="admin" element={<ProjectsAdmin />} />
            <Route path="admin/projects/new" element={<ProjectEditor />} />
            <Route path="admin/projects/:id" element={<ProjectEditor />} />
            <Route path="admin/images" element={<ImagesAdmin />} />
            <Route path="admin/site" element={<SiteAdmin />} />
            <Route path="admin/experience" element={<ExperienceAdmin />} />
          </Route>
        </Route>
      </Routes>
      <CommandPalette />
    </>
  );
}
