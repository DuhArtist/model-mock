import { Link } from 'react-router-dom';

export default function AdminDashboard() {
  return (
    <div className="p-6">
      <h1 className="type-h1 mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          to="/admin/artworks"
          className="rounded-lg border border-border bg-background p-6 transition-colors hover:border-foreground/40 hover:bg-muted/50"
        >
          <h2 className="type-h3 mb-2">Artworks</h2>
          <p className="type-body text-muted-foreground">
            Manage your art portfolio.
          </p>
        </Link>
        <Link
          to="/admin/music"
          className="rounded-lg border border-border bg-background p-6 transition-colors hover:border-foreground/40 hover:bg-muted/50"
        >
          <h2 className="type-h3 mb-2">Music</h2>
          <p className="type-body text-muted-foreground">
            Manage releases and tracks.
          </p>
        </Link>
        <Link
          to="/admin/orders"
          className="rounded-lg border border-border bg-background p-6 transition-colors hover:border-foreground/40 hover:bg-muted/50"
        >
          <h2 className="type-h3 mb-2">Orders</h2>
          <p className="type-body text-muted-foreground">Review and fulfill paid orders.</p>
        </Link>
        <Link
          to="/admin/products"
          className="rounded-lg border border-border bg-background p-6 transition-colors hover:border-foreground/40 hover:bg-muted/50"
        >
          <h2 className="type-h3 mb-2">Products</h2>
          <p className="type-body text-muted-foreground">Manage the shop catalog.</p>
        </Link>
        <Link
          to="/admin/collections"
          className="rounded-lg border border-border bg-background p-6 transition-colors hover:border-foreground/40 hover:bg-muted/50"
        >
          <h2 className="type-h3 mb-2">Collections</h2>
          <p className="type-body text-muted-foreground">Organize artworks into groups.</p>
        </Link>
        <Link
          to="/admin/messages"
          className="rounded-lg border border-border bg-background p-6 transition-colors hover:border-foreground/40 hover:bg-muted/50"
        >
          <h2 className="type-h3 mb-2">Messages</h2>
          <p className="type-body text-muted-foreground">Read contact submissions.</p>
        </Link>
      </div>
    </div>
  );
}