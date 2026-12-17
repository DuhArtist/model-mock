import { useArtworks } from '@/lib/queries/artworks';
import { Hero } from '@/components/home/Hero';
import { HomeArtStrip } from '@/components/home/HomeArtStrip';
import { HomeMusicStrip } from '@/components/home/HomeMusicStrip';
import { HomeShopGrid } from '@/components/home/HomeShopGrid';
import { HueBar } from '@/components/layout/HueBar';
import { Container } from '@/components/layout/Container';

export default function Home() {
  const { data: artData } = useArtworks({ page: 1, limit: 6 });
  const heroArtworks = artData?.items ?? [];

  return (
    <>
      <Hero artworks={heroArtworks} />
      <HomeArtStrip />
      <HomeMusicStrip />
      <HomeShopGrid />
    </>
  );
}