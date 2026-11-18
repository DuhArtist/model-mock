import { Link } from 'react-router-dom';

export default function AdminDashboard() {
  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-semibold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4">
        <Link
          to="/admin/artworks"
          className="rounded-lg border p-6 hover:border-primary hover:bg-muted/50"
        >
          <h2 className="mb-2 text-lg font-medium">Artworks</h2>
          <p className="text-sm text-muted-foreground">
            Manage your art portfolio.
          </p>
        </Link>
        <Link
          to="/admin/music"
          className="rounded-lg border p-6 hover:border-primary hover:bg-muted/50"
        >
          <h2 className="mb-2 text-lg font-medium">Music</h2>
          <p className="text-sm text-muted-foreground">
            Manage releases and tracks.
          </p>
        </Link>
        <Link
          to="/admin/orders"
          className="rounded-lg border p-6 hover:border-primary hover:bg-muted/50"
        >
          <h2 className="mb-2 text-lg font-medium">Orders</h2>
          <p className="text-sm text-muted-foreground">Review and fulfill paid orders.</p>
        </Link>
        <Link
          to="/admin/products"
          className="rounded-lg border p-6 hover:border-primary hover:bg-muted/50"
        >
          <h2 className="mb-2 text-lg font-medium">Products</h2>
          <p className="text-sm text-muted-foreground">Manage the shop catalog.</p>
        </Link>
      </div>
    </div>
  );
}