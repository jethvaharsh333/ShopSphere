 import { ReactNode } from 'react';
 import { Card, CardContent } from '@/components/ui/card';
 import { cn } from '@/lib/utils';
 
 interface StatsCardProps {
   title: string;
   value: string | number;
   icon?: ReactNode;
   trend?: {
     value: number;
     isPositive: boolean;
   };
   className?: string;
 }
 
 export function StatsCard({ title, value, icon, trend, className }: StatsCardProps) {
   return (
     <Card className={cn('', className)}>
       <CardContent className="p-6 h-full">
         <div className="flex items-center justify-between h-full">
           <div className="space-y-1">
             <p className="text-sm font-medium text-muted-foreground">{title}</p>
             <p className="text-2xl font-bold">{value}</p>
             {trend && (
               <p
               className={cn(
                   'text-xs font-medium',
                   trend.isPositive ? 'text-primary' : 'text-destructive'
                 )}
               >
                 {trend.isPositive ? '+' : ''}{trend.value}% from last month
               </p>
             )}
           </div>
           <div className="flex h-8 w-8  text-primary">
             {icon}
           </div>
         </div>
       </CardContent>
     </Card>
   );
 }