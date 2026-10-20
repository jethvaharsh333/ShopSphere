import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import type { Category } from '@/features/admin/types';

interface CategoryBarProps {
  categories: Category[];
}

export function CategoryBar({ categories }: CategoryBarProps) {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const activeCategory = searchParams.get('categoryId');

  if (categories.length === 0) return null;

  return (
    <ScrollArea className="w-full border-b">
      <div className="container flex items-center gap-2 py-3">
        <Link
          to="/products"
          className={cn(
            'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
            !activeCategory
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:text-foreground'
          )}
        >
          {t('common.all')}
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.categoryId}
            to={`/products?categoryId=${cat.categoryId}`}
            className={cn(
              'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
              activeCategory === cat.categoryId
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:text-foreground'
            )}
          >
            {cat.name}
          </Link>
        ))}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
