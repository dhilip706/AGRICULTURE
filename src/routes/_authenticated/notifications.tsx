import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { Bell, Check } from "lucide-react";
import { useEffect } from "react";

export const Route = createFileRoute("/_authenticated/notifications")({
  component: Notifications,
});

function Notifications() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data, refetch } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await supabase.from("notifications").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  useEffect(() => {
    const ch = supabase.channel("notif").on("postgres_changes",
      { event: "*", schema: "public", table: "notifications" }, () => { refetch(); qc.invalidateQueries({ queryKey: ["notif-unread"] }); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [refetch, qc]);

  async function markAllRead() {
    await supabase.from("notifications").update({ read: true }).eq("read", false);
    refetch();
    qc.invalidateQueries({ queryKey: ["notif-unread"] });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{t("notifications")}</h1>
        <Button variant="outline" size="sm" onClick={markAllRead}><Check className="mr-2 h-4 w-4" />{t("markAllRead")}</Button>
      </div>

      {data && data.length ? (
        <div className="space-y-2">
          {data.map((n) => (
            <Card key={n.id} className={!n.read ? "border-primary/50" : undefined}>
              <CardContent className="flex items-start gap-3 py-4">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary"><Bell className="h-4 w-4" /></div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{n.title}</span>
                    {!n.read && <Badge variant="secondary">{t("new")}</Badge>}
                  </div>
                  {n.message && <p className="text-sm text-muted-foreground">{n.message}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString()}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">
          <Bell className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
          {t("noNotifications")}
        </CardContent></Card>
      )}
    </div>
  );
}
