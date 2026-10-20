 import { ReactNode } from 'react';
 import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
 } from '@/components/ui/table';
 import { Skeleton } from '@/components/ui/skeleton';
 
 interface Column<T> {
   key: string;
   header: string;
   cell: (item: T) => ReactNode;
   className?: string;
 }
 
 interface DataTableProps<T> {
   columns: Column<T>[];
   data: T[];
   loading?: boolean;
   emptyMessage?: string;
   keyExtractor: (item: T) => string;
 }
 
 export function DataTable<T>({
   columns,
   data,
   loading,
   emptyMessage = 'No data found',
   keyExtractor,
 }: DataTableProps<T>) {
   if (loading) {
     return (
       <div className="space-y-3">
         {[...Array(5)].map((_, i) => (
           <Skeleton key={i} className="h-12 w-full" />
         ))}
       </div>
     );
   }
 
   if (data.length === 0) {
     return (
       <div className="flex h-32 items-center justify-center text-muted-foreground">
         {emptyMessage}
       </div>
     );
   }
 
   return (
     <div className="rounded-md border">
       <Table>
         <TableHeader>
           <TableRow>
             {columns.map((column) => (
               <TableHead key={column.key} className={column.className}>
                 {column.header}
               </TableHead>
             ))}
           </TableRow>
         </TableHeader>
         <TableBody>
           {data.map((item) => (
             <TableRow key={keyExtractor(item)}>
               {columns.map((column) => (
                 <TableCell key={column.key} className={column.className}>
                   {column.cell(item)}
                 </TableCell>
               ))}
             </TableRow>
           ))}
         </TableBody>
       </Table>
     </div>
   );
 }