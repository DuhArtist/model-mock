import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Shell } from '@/components/layout/Shell';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { AdminShell } from '@/components/layout/AdminShell';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { Analytics } from '@/components/Analytics';

const Home = lazy(() => import('@/pages/Home'));
const Feed = lazy(() => import('@/pages/Feed'));
const Music           = lazy(() => import('@/pages/Music'));
const MusicDetail     = lazy(() => import('@/pages/MusicDetail'));
const Art             = lazy(() => import('@/pages/Art'));
const ArtDetail       = lazy(() => import('@/pages/ArtDetail'));
const Shop            = lazy(() => import('@/pages/Shop'));
const ShopDetail      = lazy(() => import('@/pages/ShopDetail'));
const Contact         = lazy(() => import('@/pages/Contact'));
const About           = lazy(() => import('@/pages/About'));
const NotFound        = lazy(() => import('@/pages/NotFound'));
const Checkout        = lazy(() => import('@/pages/Checkout'));
const CheckoutSuccess = lazy(() => import('@/pages/CheckoutSuccess'));
const CheckoutCancel  = lazy(() => import('@/pages/CheckoutCancel'));
const AdminLogin       = lazy(() => import('@/pages/AdminLogin'));
const AdminDashboard   = lazy(() => import('@/pages/AdminDashboard'));
const AdminArtworks    = lazy(() => import('@/pages/admin/AdminArtworks').then(m => ({ default: m.AdminArtworks })));
const AdminMusic       = lazy(() => import('@/pages/admin/AdminMusic').then(m => ({ default: m.AdminMusic })));
const AdminOrders      = lazy(() => import('@/pages/admin/AdminOrders'));
const AdminOrderDetail = lazy(() => import('@/pages/admin/AdminOrderDetail'));
const AdminProducts    = lazy(() => import('@/pages/admin/AdminProducts'));
const AdminMessages = lazy(() => import('@/pages/admin/AdminMessages').then(m => ({ default: m.AdminMessages })));
const AdminPosts = lazy(() => import('@/pages/admin/AdminPosts').then(m => ({ default: m.AdminPosts })));
const Subscribe = lazy(() => import('@/pages/Subscribe'));
const FanLogin = lazy(() => import('@/pages/auth/Login'));
const FanMagic = lazy(() => import('@/pages/auth/Magic'));
const FanRegister = lazy(() => import('@/pages/auth/Register'));
const Account = lazy(() => import('@/pages/Account'));

function App() {
  return (
    <Suspense fallback={null}>
      <Analytics />
      <ScrollToTop />
      <Routes>
        {/* Public site — wrapped in Shell (Navbar + Footer) */}
        <Route element={<Shell />}>
          <Route path="/" element={<Feed />} />
          <Route path="/gallery" element={<Home />} />
          <Route path="/music" element={<Music />} />
          <Route path="/music/:slug" element={<MusicDetail />} />
          <Route path="/art" element={<Art />} />
          <Route path="/art/:slug" element={<ArtDetail />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/shop/:slug" element={<ShopDetail />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/checkout/success" element={<CheckoutSuccess />} />
          <Route path="/checkout/cancel" element={<CheckoutCancel />} />
          <Route path="/subscribe" element={<Subscribe />} />
          <Route path="/auth/login" element={<FanLogin />} />
          <Route path="/auth/magic" element={<FanMagic />} />
          <Route path="/auth/register" element={<FanRegister />} />
          <Route path="/account" element={<Account />} />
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
          <Route path="collections" element={<Navigate to="/admin/artworks?tab=collections" replace />} />
          <Route path="messages" element={<AdminMessages />} />
          <Route path="music" element={<AdminMusic />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrderDetail />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="posts" element={<AdminPosts />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;