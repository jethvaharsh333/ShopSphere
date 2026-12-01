import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import type { Category } from '@/features/admin/types';

interface CategoryBarProps {
  categories: Category[];
  mode?: 'link' | 'controlled';
  selectedCategoryIds?: string[];
  onToggleCategory?: (categoryId: string) => void;
  onClearCategories?: () => void;
}

export function CategoryBar({
  categories,
  mode = 'link',
  selectedCategoryIds = [],
  onToggleCategory,
  onClearCategories,
}: CategoryBarProps) {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const activeCategoryId = searchParams.get('categoryId');

  if (categories.length === 0) return null;

  // Only top-level categories are shown; children are never opened.
  const parentCategories = categories.filter((c) => !c.parentId);
  const isControlled = mode === 'controlled';

  // Determine active parent category if activeCategoryId is a parent or subcategory
  const activeCategory = categories.find((c) => c.categoryId === activeCategoryId);
  const activeParentId =
    activeCategory?.parentId ||
    (parentCategories.some((p) => p.categoryId === activeCategoryId)
      ? activeCategoryId
      : undefined);

  // Subcategories belonging to the active parent (link mode only)
  const activeSubcategories =
    !isControlled && activeParentId
      ? categories.filter((c) => c.parentId === activeParentId)
      : [];

  const isCategorySelected = (categoryId: string) =>
    selectedCategoryIds.includes(categoryId);

  const allActive = isControlled ? selectedCategoryIds.length === 0 : !activeCategoryId;

  return (
    <div className="w-full border-b bg-background">
      {/* Primary Top-Level Category Bar */}
      <ScrollArea className="w-full">
        <div className="container flex items-center gap-2 py-3">
          {isControlled ? (
            <button
              type="button"
              onClick={onClearCategories}
              className={cn(
                'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                allActive
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              )}
              aria-pressed={allActive}
            >
              {t('common.all')}
            </button>
          ) : (
            <Link
              to="/products"
              className={cn(
                'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                allActive
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              )}
            >
              {t('common.all')}
            </Link>
          )}

          {parentCategories.map((cat) => {
            const isSelected = isControlled
              ? isCategorySelected(cat.categoryId)
              : activeCategoryId === cat.categoryId || activeParentId === cat.categoryId;

            if (isControlled) {
              return (
                <button
                  key={cat.categoryId}
                  type="button"
                  onClick={() => onToggleCategory?.(cat.categoryId)}
                  className={cn(
                    'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                    isSelected
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  )}
                  aria-pressed={isSelected}
                >
                  {cat.name}
                </button>
              );
            }

            return (
              <Link
                key={cat.categoryId}
                to={`/products?categoryId=${cat.categoryId}`}
                className={cn(
                  'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                  isSelected
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                )}
              >
                {cat.name}
              </Link>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {/* Secondary Subcategory Bar (link mode only, e.g. ProductListing) */}
      {activeSubcategories.length > 0 && (
        <ScrollArea className="w-full border-t bg-muted/20">
          <div className="container flex items-center gap-2 py-2">
            <Link
              to={`/products?categoryId=${activeParentId}`}
              className={cn(
                'shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors',
                activeCategoryId === activeParentId
                  ? 'bg-primary/10 font-semibold text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              All {categories.find((c) => c.categoryId === activeParentId)?.name}
            </Link>
            {activeSubcategories.map((sub) => (
              <Link
                key={sub.categoryId}
                to={`/products?categoryId=${sub.categoryId}`}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors',
                  activeCategoryId === sub.categoryId
                    ? 'bg-primary font-semibold text-primary-foreground shadow-sm'
                    : 'bg-muted/50 text-muted-foreground hover:text-foreground'
                )}
              >
                {sub.name}
              </Link>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      )}
    </div>
  );
}
