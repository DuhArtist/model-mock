import { Routes, Route } from 'react-router-dom';
import { Shell } from '@/components/layout/Shell';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import Home from '@/pages/Home';
import Music from '@/pages/Music';
import Art from '@/pages/Art';
import Shop from '@/pages/Shop';
import Contact from '@/pages/Contact';
import About from '@/pages/About';
import NotFound from '@/pages/NotFound';
import AdminLogin from '@/pages/AdminLogin';
import AdminDashboard from '@/pages/AdminDashboard';
import { AdminArtworks } from '@/pages/admin/AdminArtworks';
import { AdminMusic } from '@/pages/admin/AdminMusic';
import { AdminShell } from '@/components/layout/AdminShell';
import ArtDetail from '@/pages/ArtDetail';
import MusicDetail from '@/pages/MusicDetail';

function App() {
  return (
    <Routes>
      {/* Public site — wrapped in Shell (Navbar + Footer) */}
      <Route element={<Shell />}>
        <Route path="/" element={<Home />} />
        <Route path="/music" element={<Music />} />
        <Route path="/music/:slug" element={<MusicDetail />} />
        <Route path="/art" element={<Art />} />
        <Route path="/art/:slug" element={<ArtDetail />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Admin login — standalone, no shell */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Admin area — protected, wrapped in AdminShell */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="artworks" element={<AdminArtworks />} />
        <Route path="music" element={<AdminMusic />} />
      </Route>
    </Routes>
  );
}

export default App;