import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ChevronRight } from 'lucide-react';
import type { Banner } from '@/features/admin/types';

interface HeroBannerProps {
  banners: Banner[];
}

export function HeroBanner({ banners }: HeroBannerProps) {
  const { t } = useTranslation();

  if (banners.length === 0) {
    return (
      <section className="bg-muted">
        <div className="container py-16 md:py-24">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              {t('hero.title')}
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              {t('hero.subtitle')}
            </p>
            <div className="mt-8 flex gap-3">
              <Button size="lg" asChild>
                <Link to="/products">
                  {t('home.shop_now')} <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/products?isFeatured=true">{t('hero.featured_items')}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const banner = banners[0];

  return (
    <section className="relative bg-muted overflow-hidden">
      {banner.imageUrl && (
        <img
          src={banner.imageUrl}
          alt={banner.title || 'Banner'}
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />
      )}
      <div className="container relative py-16 md:py-24">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
            {banner.title || t('hero.title')}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            {t('hero.subtitle')}
          </p>
          <div className="mt-8 flex gap-3">
            <Button size="lg" asChild>
              <Link to={banner.linkUrl || '/products'}>
                {t('home.shop_now')} <ChevronRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
