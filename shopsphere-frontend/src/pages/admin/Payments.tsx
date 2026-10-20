import { useEffect } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { DataTable } from "@/components/admin/DataTable";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Card, CardContent } from "@/components/ui/card";
import { usePayments } from "@/features/admin/payment/payment.hooks";
import type { Payment } from "@/features/admin/types";

export default function Payments() {
  const { payments, loadingList, loadPayments } = usePayments();
  useEffect(() => {
    loadPayments(); 
  }, []);

  const columns = [
    {
      key: "id",
      header: "Transaction ID",
      cell: (p: Payment) => (
        <span className="font-mono text-sm">
          {p.transactionId || p.paymentId}
        </span>
      ),
    },
    { key: "gateway", header: "Gateway", cell: (p: Payment) => p.method },
    { key: "amount", header: "Amount", cell: (p: Payment) => `₹${p.amount}` },
    {
      key: "status",
      header: "Status",
      cell: (p: Payment) => <StatusBadge status={p.status} />,
    },
    {
      key: "date",
      header: "Date",
      cell: (p: Payment) => new Date(p.createdAt)
                            .toLocaleString(
                              "en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: true }
                            ).replace(",", "")
    },
  ];

  return (
    <div>
      <PageHeader title="Payments" description="View payment transactions" />
      <Card>
        <CardContent className="p-4">
          <DataTable
            columns={columns}
            data={payments}
            loading={loadingList}
            keyExtractor={(p) => p.paymentId}
          />
        </CardContent>
      </Card>
    </div>
  );
}
