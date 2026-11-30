import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Loader2, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { shopApi } from "@/features/customer/shop/services/shop.api";
import type { Product } from "@/features/admin/types";

const DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;
const RESULT_LIMIT = 6;

export function SearchBar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < MIN_QUERY_LENGTH) {
      setResults([]);
      setIsLoading(false);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const products = await shopApi.searchProducts(
          trimmed,
          RESULT_LIMIT,
          controller.signal
        );

        if (controller.signal.aborted) return;

        setResults(products);
        setActiveIndex(products.length > 0 ? 0 : -1);
      } catch {
        if (controller.signal.aborted) return;

        setResults([]);
        setActiveIndex(-1);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const handleOutsidePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsidePointerDown);
    return () =>
      document.removeEventListener("mousedown", handleOutsidePointerDown);
  }, []);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setActiveIndex(-1);

    if (value.trim().length < MIN_QUERY_LENGTH) {
      setResults([]);
      setIsLoading(false);
      setIsOpen(false);
      return;
    }

    setResults([]);
    setIsLoading(true);
    setIsOpen(true);
  };

  const handleSelect = (product: Product) => {
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
    navigate(`/products/${product.productId}`);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (results.length > 0) {
      handleSelect(results[activeIndex] ?? results[0]);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (event.key === "ArrowDown") {
      if (!isOpen) {
        if (query.trim().length >= MIN_QUERY_LENGTH) setIsOpen(true);
        return;
      }

      event.preventDefault();
      if (results.length === 0) return;

      setActiveIndex((current) => (current + 1) % results.length);
      return;
    }

    if (event.key === "ArrowUp") {
      if (!isOpen) {
        if (query.trim().length >= MIN_QUERY_LENGTH) setIsOpen(true);
        return;
      }

      event.preventDefault();
      if (results.length === 0) return;

      setActiveIndex(
        (current) => (current - 1 + results.length) % results.length
      );
      return;
    }

    if (event.key === "Enter" && isOpen && results.length > 0) {
      event.preventDefault();
      handleSelect(results[activeIndex] ?? results[0]);
    }
  };

  const showDropdown =
    isOpen && query.trim().length >= MIN_QUERY_LENGTH;

  return (
    <div ref={rootRef} className="relative w-full">
      <form role="search" onSubmit={handleSubmit} className="relative w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="search"
          placeholder={t("common.search_placeholder")}
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          onFocus={() => {
            if (query.trim().length >= MIN_QUERY_LENGTH) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full pl-9 pr-9 h-9"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={
            showDropdown && activeIndex >= 0
              ? `${listboxId}-${activeIndex}`
              : undefined
          }
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </form>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-full z-[60] mt-2 overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-lg">
          {isLoading ? (
            <div className="flex items-center gap-2 px-3 py-4 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t("common.searching")}
            </div>
          ) : results.length > 0 ? (
            <ul
              id={listboxId}
              role="listbox"
              aria-label={t("common.product_suggestions")}
              className="max-h-80 overflow-y-auto py-1"
            >
              {results.map((product, index) => (
                <li key={product.productId} role="presentation">
                  <button
                    type="button"
                    id={`${listboxId}-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors ${
                      index === activeIndex
                        ? "bg-accent text-accent-foreground"
                        : "hover:bg-accent/60"
                    }`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleSelect(product)}
                    onMouseEnter={() => setActiveIndex(index)}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                      {product.attachments?.[0] ? (
                        <img
                          src={product.attachments[0].url}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-lg">📦</span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {product.name}
                      </span>
                      <span className="block text-sm font-semibold text-primary">
                        ₹{product.price}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-3 py-4 text-sm text-muted-foreground">
              {t("common.no_products_found")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
