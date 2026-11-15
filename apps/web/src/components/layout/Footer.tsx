export function Footer() {
  return (
    <footer className="border-t border-border mt-auto">
      <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} DuhArtist
        </p>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>Instagram</span>
          <span>Bandcamp</span>
          <span>Spotify</span>
        </div>
      </div>
    </footer>
  );
}