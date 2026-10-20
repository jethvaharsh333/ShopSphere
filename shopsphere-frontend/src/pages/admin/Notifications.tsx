 import { PageHeader } from '@/components/admin/PageHeader';
 import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
 
 export default function Notifications() {
   return (
     <div>
       <PageHeader title="Notifications" description="Manage notifications and emails" />
       <Card><CardHeader><CardTitle>Coming Soon</CardTitle></CardHeader><CardContent><p className="text-muted-foreground">Notification management will be available here.</p></CardContent></Card>
     </div>
   );
 }