import { HueBarProvider } from './HueBarProvider';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { GlobalCartButton } from './GlobalCartButton';
import { BackToTop } from './BackToTop';
import { ContentProtectionGate } from './ContentProtectionGate';
import { PageFade } from '@/components/motion/PageFade';

export function Shell() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <HueBarProvider>
        <GlobalCartButton />
        <Navbar />
        <main id="main-content" className="flex-1 lg:pl-(--sidebar-width)">
          <ContentProtectionGate>
            <PageFade>
              <Outlet />
            </PageFade>
          </ContentProtectionGate>
        </main>
        <Footer />
        <BackToTop />
      </HueBarProvider>
    </div>
  );
}