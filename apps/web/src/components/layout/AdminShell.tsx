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
  { to: '/admin/music', label: 'Music' },
  { to: '/admin/products', label: 'Shop'},
  { to: '/admin/contact', label: 'Contact', disabled: true },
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
    <div className="flex min-h-screen bg-muted/20">
      {/* Sidebar */}
      <aside className="flex w-56 flex-col border-r bg-background">
        <div className="border-b p-4">
          <Link to="/" className="text-lg font-semibold">
            DuhArtist
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">Admin</p>
        </div>

        <nav className="flex-1 space-y-1 p-2">
          {navItems.map((item) => {
            if (item.disabled) {
              return (
                <span
                  key={item.to}
                  className="block cursor-not-allowed rounded-md px-3 py-2 text-sm text-muted-foreground/50"
                  title="Coming in Phase 3"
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
                  `block rounded-md px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-muted'
                  }`
                }
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t p-2">
          <Link
            to="/"
            className="block rounded-md px-3 py-2 text-sm hover:bg-muted"
          >
            ← Back to site
          </Link>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex flex-1 flex-col">
        {/* Top bar */}
        <header className="flex h-14 items-center justify-between border-b bg-background px-6">
          <div />
          <div className="flex items-center gap-4">
            {user && (
              <span className="text-sm text-muted-foreground">
                {user.email}
              </span>
            )}
            <button
              onClick={handleLogout}
              className="rounded-md border px-3 py-1 text-sm hover:bg-muted"
            >
              Log out
            </button>
          </div>
        </header>

        {/* Routed page */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}