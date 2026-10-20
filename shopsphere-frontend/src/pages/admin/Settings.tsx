 import { PageHeader } from '@/components/admin/PageHeader';
 import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
 
 export default function Settings() {
   return (
     <div>
       <PageHeader title="Settings" description="Configure site settings" />
       <Card><CardHeader><CardTitle>Site Configuration</CardTitle></CardHeader><CardContent><p className="text-muted-foreground">Site settings management will be available here.</p></CardContent></Card>
     </div>
   );
 }