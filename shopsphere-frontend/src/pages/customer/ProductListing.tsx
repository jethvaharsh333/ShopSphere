import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ProductCard } from "@/components/customer/ProductCard";

import { ProductFilter } from "@/components/customer/ProductFilter";
import { useShop } from "@/features/customer/shop/shop.hooks";
import { useAuth } from "@/features/auth/auth.hooks";
import { useCart } from "@/features/customer/cart/cart.hooks";
import { useWishlist } from "@/features/customer/wishlist/wishlist.hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useAuthAction } from "@/hooks/useAuthAction";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
const ProductListing = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    products,
    productsCount,
    loadingProducts,
    categories,
    loadProducts,
    loadCategories,
    compareList,
    toggleCompare,
  } = useShop();
  const { user, isAuthenticated } = useAuth();
  const { addItem, addingToCart } = useCart();
  const {
    isInWishlist,
    addItem: addWish,
    removeItem: removeWish,
    items: wishlistItems,
  } = useWishlist();
  const { requireAuth } = useAuthAction();

  const categoryId = searchParams.get("categoryId") || undefined;
  const search = searchParams.get("search") || undefined;
  const isFeatured = searchParams.get("isFeatured") === "true" || undefined;
  const sort = searchParams.get("sort") || "newest";
  const minPrice = searchParams.get("minPrice")
    ? Number(searchParams.get("minPrice"))
    : undefined;
  const maxPrice = searchParams.get("maxPrice")
    ? Number(searchParams.get("maxPrice"))
    : undefined;
  const rating = searchParams.get("rating")
    ? Number(searchParams.get("rating"))
    : undefined;
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = 12;

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    const sortMap: Record<string, { _sort: string; _order: string }> = {
      "price-asc": { _sort: "price", _order: "asc" },
      "price-desc": { _sort: "price", _order: "desc" },
      newest: { _sort: "createdAt", _order: "desc" },
      name: { _sort: "name", _order: "asc" },
    };

    const sortParams = sortMap[sort] || {};

    loadProducts({
      categoryId,
      search,
      isFeatured,
      minPrice,
      maxPrice,
      rating,
      page,
      pageSize,
      ...sortParams,
    });
  }, [categoryId, search, isFeatured, sort, minPrice, maxPrice, rating, page]);

  const handleApplyFilters = (newFilters: {
    minPrice?: number;
    maxPrice?: number;
    rating?: number;
    categoryId?: string;
    sort?: string;
  }) => {
    const params = new URLSearchParams(searchParams);

    if (newFilters.categoryId && newFilters.categoryId !== "all")
      params.set("categoryId", newFilters.categoryId);
    else params.delete("categoryId");

    if (newFilters.minPrice !== undefined)
      params.set("minPrice", newFilters.minPrice.toString());
    else params.delete("minPrice");

    if (newFilters.maxPrice !== undefined)
      params.set("maxPrice", newFilters.maxPrice.toString());
    else params.delete("maxPrice");

    if (newFilters.rating !== undefined)
      params.set("rating", newFilters.rating.toString());
    else params.delete("rating");

    if (newFilters.sort) params.set("sort", newFilters.sort);
    else params.delete("sort");

    params.delete("page");
    setSearchParams(params);
  };

  const handlePageChange = (nextPage: number) => {
    const params = new URLSearchParams(searchParams);
    if (nextPage <= 1) params.delete("page");
    else params.set("page", nextPage.toString());
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddToCart = (productId: string) => {
    requireAuth(() => {
      addItem(productId);
    });
  };

  const [addingProductId, setAddingProductId] = useState<string | null>(null);

  useEffect(() => {
    if (!addingToCart) {
      setAddingProductId(null);
    }
  }, [addingToCart]);

  const handleToggleWishlist = (productId: string) => {
    requireAuth(() => {
      const existing = wishlistItems.find((i) => i.productId === productId);
      if (existing) removeWish(existing.wishlistId);
      else addWish(productId);
    });
  };

  const totalPages = Math.max(1, Math.ceil(productsCount / pageSize));

  useEffect(() => {
    if (!loadingProducts && productsCount > 0 && page > totalPages) {
      handlePageChange(1);
    }
  }, [loadingProducts, productsCount, page, totalPages]);

  return (
    <div>

      <div className="container py-6">
        <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
          <div className="flex-1">
            <h1 className="text-2xl font-bold tracking-tight">
              {search
                ? `${t("listing.results_for")} "${search}"`
                : isFeatured
                  ? t("listing.featured_products")
                  : t("listing.all_products")}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {productsCount}{" "}
              {productsCount !== 1
                ? t("listing.products_found")
                : t("listing.product_found")}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <ProductFilter
              onApply={handleApplyFilters}
              initialFilters={{
                minPrice,
                maxPrice,
                rating,
                categoryId,
                sort,
              }}
              categories={categories}
            />
          </div>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard
                  key={product.productId}
                  product={product}
                  onAddToCart={handleAddToCart}
                  onToggleWishlist={handleToggleWishlist}
                  onToggleCompare={toggleCompare}
                  isInWishlist={isInWishlist(product.productId)}
                  isInCompare={compareList.includes(product.productId)}
                  isAddingToCart={
                    addingToCart && addingProductId === product.productId
                  }
                />
              ))}
            </div>
            {totalPages > 1 && (
              <Pagination className="mt-8">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => { e.preventDefault(); if (page > 1) handlePageChange(page - 1); }}
                      className={page <= 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                    .map((p, idx, arr) => {
                      const prev = arr[idx - 1];
                      const showGap = prev && p - prev > 1;
                      return (
                        <PaginationItem key={p}>
                          {showGap && <span className="px-2 text-muted-foreground">...</span>}
                          <PaginationLink
                            href="#"
                            isActive={p === page}
                            onClick={(e) => { e.preventDefault(); handlePageChange(p); }}
                          >
                            {p}
                          </PaginationLink>
                        </PaginationItem>
                      );
                    })}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => { e.preventDefault(); if (page < totalPages) handlePageChange(page + 1); }}
                      className={page >= totalPages ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-lg">{t("listing.no_products")}</p>
            <p className="text-sm mt-1">{t("listing.try_adjusting")}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductListing;
