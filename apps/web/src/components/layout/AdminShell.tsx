import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth.store';

type NavItem = {
  to: string;
  label: string;
  disabled?: boolean;
};

const navItems: NavItem[] = [
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/artworks', label: 'Artworks' },
  { to: '/admin/collections', label: 'Collections' },
  { to: '/admin/music', label: 'Music' },
  { to: '/admin/products', label: 'Shop' },
  { to: '/admin/messages', label: 'Messages' },
];

export function AdminShell() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  function handleLogout() {
    clearAuth();
    toast.success('Logged out');
    navigate('/admin/login');
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className="flex w-(--sidebar-width) flex-col border-r border-border bg-background"
        aria-label="Admin"
      >
        <div className="border-b border-border px-4 py-4">
          <Link to="/" aria-label="DuhArtist — home">
            <img
              src="/brand/logo-wordmark-black.svg"
              alt="DuhArtist"
              className="h-6 w-auto"
            />
          </Link>
          <p className="type-caption mt-2 text-muted-foreground">Admin</p>
        </div>

        <nav className="flex-1 space-y-1 p-2" aria-label="Admin sections">
          {navItems.map((item) => {
            if (item.disabled) {
              return (
                <span
                  key={item.to}
                  className="type-body block cursor-not-allowed rounded-md px-3 py-2 text-muted-foreground/50"
                  title="Not yet available"
                >
                  {item.label}
                </span>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `type-body block rounded-md px-3 py-2 transition-colors ${
                    isActive
                      ? 'bg-muted font-medium text-foreground'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  }`
                }
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <Link
            to="/"
            className="type-body block rounded-md px-3 py-2 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
          >
            ← Back to site
          </Link>
        </div>

        <div className="border-t border-border px-4 py-4">
          <p className="type-caption text-muted-foreground">
            DuhArtist Creative Entity LLC.
          </p>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-background px-6">
          <div />
          <div className="flex items-center gap-4">
            {user && (
              <span className="type-caption text-muted-foreground">
                {user.email}
              </span>
            )}
            <button
              onClick={handleLogout}
              className="type-body rounded-md border border-border px-3 py-1 transition-colors hover:bg-muted"
            >
              Log out
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}