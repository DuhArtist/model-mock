import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { GlobalCartButton } from './GlobalCartButton';
import { PageFade } from '@/components/motion/PageFade';

export function Shell() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:shadow-lg focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <GlobalCartButton />
      <Navbar />
      <main id="main-content" className="flex-1 lg:pl-(--sidebar-width)">
        <PageFade>
          <Outlet />
        </PageFade>
      </main>
      <Footer />
    </div>
  );
}