import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, PackageSearch, TrendingDown } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { InventoryGap } from '@/features/admin/types';
import { productApi } from '@/features/admin/product/services/product.api';
import { PageHeader } from './PageHeader';

export function InventoryInsights() {
    const [gaps, setGaps] = useState<InventoryGap[]>([]);
    const [loading, setLoading] = useState(true);

    const loadGaps = async () => {
        setLoading(true);
        try {
            const data = await productApi.getInventoryGaps();
            setGaps(data);
        } catch (error) {
            console.error("Failed to fetch insights", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadGaps(); }, []);

    return (
        <div className="pt-6">
            <PageHeader
                title="AI Inventory Insights"
                description="Semantic analysis of stock gaps and trend risks."
            />

            <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2">
                {gaps.map((gap) => (
                    // Updated to camelCase: productId, risklevel
                    <Card key={gap.productId} className={`border-l-4 ${gap.risklevel === 'CRITICAL' ? 'border-l-destructive' : 'border-l-primary'}`}>
                        <CardHeader className="pb-2">
                            <div className="flex justify-between items-start">
                                <div className="space-y-1">
                                    <Badge variant={gap.risklevel === 'CRITICAL' ? 'destructive' : 'secondary'}>
                                        {gap.risklevel} RISK
                                    </Badge>
                                    {/* Updated to camelCase: productName */}
                                    <CardTitle className="text-xl">{gap.productName}</CardTitle>
                                    <CardDescription>{gap.category}</CardDescription>
                                </div>
                                {gap.risklevel === 'CRITICAL' ? <AlertTriangle className="text-destructive h-6 w-6" /> : <CheckCircle2 className="text-primary h-6 w-6" />}
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="p-3 bg-muted rounded-lg text-sm italic border">
                                    "{gap.insight}"
                                </div>
                                
                                <div className="grid grid-cols-2 gap-4 pt-2">
                                    <div className="flex flex-col">
                                        <span className="text-xs text-muted-foreground uppercase font-semibold">Best Backup</span>
                                        <span className="flex items-center gap-2 font-medium">
                                            <PackageSearch className="h-4 w-4 text-muted-foreground" />
                                            {/* Updated to camelCase: bestAlternative */}
                                            {gap.bestAlternative}
                                        </span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xs text-muted-foreground uppercase font-semibold">Semantic Match</span>
                                        {/* Updated to camelCase: similarityScore */}
                                        <span className="font-medium">{(gap.similarityScore).toFixed(2)}% Match</span>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {gaps.length === 0 && !loading && (
                <div className="text-center py-20 border-2 border-dashed rounded-xl">
                    <TrendingDown className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium">No Inventory Gaps</h3>
                    <p className="text-muted-foreground text-sm">Your semantic coverage is healthy!</p>
                </div>
            )}
        </div>
    );
}
