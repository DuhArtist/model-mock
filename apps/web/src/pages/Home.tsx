import { useArtworks } from '@/lib/queries/artworks';
import { Hero } from '@/components/home/Hero';
import { HomeArtStrip } from '@/components/home/HomeArtStrip';
import { HomeMusicStrip } from '@/components/home/HomeMusicStrip';
import { HomeShopStrip } from '@/components/home/HomeShopStrip';

export default function Home() {
  const { data: artData } = useArtworks({ page: 1, limit: 6 });
  const heroArtworks = artData?.items ?? [];

  return (
    <>
      <Hero artworks={heroArtworks} />
      <HomeArtStrip />
      <HomeMusicStrip />
      <HomeShopStrip />
    </>
  );
}