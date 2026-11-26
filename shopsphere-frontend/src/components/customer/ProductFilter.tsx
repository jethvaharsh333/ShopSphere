
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Filter } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Category } from "@/features/admin/types"

interface ProductFilterProps {
    onApply: (filters: {
        minPrice?: number;
        maxPrice?: number;
        rating?: number;
        categoryId?: string;
        sort?: string;
    }) => void;
    initialFilters: {
        minPrice?: number;
        maxPrice?: number;
        rating?: number;
        categoryId?: string;
        sort?: string;
    };
    categories: Category[];
}

export function ProductFilter({ onApply, initialFilters, categories }: ProductFilterProps) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [minPrice, setMinPrice] = useState<string>(initialFilters.minPrice?.toString() || "");
    const [maxPrice, setMaxPrice] = useState<string>(initialFilters.maxPrice?.toString() || "");
    const [rating, setRating] = useState<string>(initialFilters.rating?.toString() || "");
    const [categoryId, setCategoryId] = useState<string>(initialFilters.categoryId || "all");
    const [sort, setSort] = useState<string>(initialFilters.sort || "newest");

    const handleApply = () => {
        onApply({
            minPrice: minPrice ? Number(minPrice) : undefined,
            maxPrice: maxPrice ? Number(maxPrice) : undefined,
            rating: rating ? Number(rating) : undefined,
            categoryId: categoryId === "all" ? undefined : categoryId,
            sort,
        });
        setOpen(false);
    };

    const handleReset = () => {
        setMinPrice("");
        setMaxPrice("");
        setRating("");
        setCategoryId("all");
        setSort("newest");
        onApply({ sort: "newest" });
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                    <Filter className="h-4 w-4" />
                    Filter & Sort
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Filter & Sort Products</DialogTitle>
                    <DialogDescription>
                        Refine your search by category, price, rating, and sort order.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label>Sort By</Label>
                        <Select value={sort} onValueChange={setSort}>
                            <SelectTrigger>
                                <SelectValue placeholder="Sort by" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="newest">{t('listing.newest')}</SelectItem>
                                <SelectItem value="price-asc">{t('listing.price_low_high')}</SelectItem>
                                <SelectItem value="price-desc">{t('listing.price_high_low')}</SelectItem>
                                <SelectItem value="name">{t('listing.name')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid gap-2">
                        <Label>Category</Label>
                        <Select value={categoryId} onValueChange={setCategoryId}>
                            <SelectTrigger>
                                <SelectValue placeholder="All Categories" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                {categories
                                    .filter((c) => !c.parentId)
                                    .map((parent) => {
                                        const subs = categories.filter((c) => c.parentId === parent.categoryId);
                                        return (
                                            <div key={parent.categoryId}>
                                                <SelectItem value={parent.categoryId} className="font-medium text-foreground">
                                                    {parent.name} (All)
                                                </SelectItem>
                                                {subs.map((sub) => (
                                                    <SelectItem key={sub.categoryId} value={sub.categoryId} className="pl-6 text-muted-foreground">
                                                        ↳ {sub.name}
                                                    </SelectItem>
                                                ))}
                                            </div>
                                        );
                                    })}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid gap-2">
                        <Label>Price Range</Label>
                        <div className="flex items-center gap-2">
                            <Input
                                type="number"
                                placeholder="Min"
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                            />
                            <span className="text-muted-foreground">-</span>
                            <Input
                                type="number"
                                placeholder="Max"
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label>Minimum Rating</Label>
                        <Select value={rating} onValueChange={setRating}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select rating" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="4">4 Stars & up</SelectItem>
                                <SelectItem value="3">3 Stars & up</SelectItem>
                                <SelectItem value="2">2 Stars & up</SelectItem>
                                <SelectItem value="1">1 Star & up</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={handleReset}>Reset</Button>
                    <Button onClick={handleApply}>Apply</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
