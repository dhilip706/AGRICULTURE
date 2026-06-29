import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { Cpu, Sprout, Thermometer, CloudRain, Waves, Power, Server, Database, Activity } from "lucide-react";
import { useEffect } from "react";

const COMPONENTS = [
  { key: "esp32", label: "ESP32", icon: Cpu },
  { key: "soil_sensor", label: "Soil Sensor", icon: Sprout },
  { key: "dht22", label: "DHT22", icon: Thermometer },
  { key: "rain_sensor", label: "Rain Sensor", icon: CloudRain },
  { key: "water_level_sensor", label: "Water Level Sensor", icon: Waves },
  { key: "relay", label: "Relay", icon: Activity },
  { key: "pump", label: "Pump", icon: Power },
  { key: "backend", label: "Backend", icon: Server },
  { key: "database", label: "Database", icon: Database },
];

export const Route = createFileRoute("/_authenticated/status")({
  component: Status,
});

function Status() {
  const { t } = useI18n();
  const { data, refetch } = useQuery({
    queryKey: ["system-status"],
    queryFn: async () => (await supabase.from("system_status").select("*")).data ?? [],
    refetchInterval: 15000,
  });

  useEffect(() => {
    const ch = supabase.channel("status").on("postgres_changes",
      { event: "*", schema: "public", table: "system_status" }, () => refetch())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [refetch]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("status")}</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COMPONENTS.map((c) => {
          const row = data?.find((r) => r.component === c.key);
          const status = row?.status ?? "offline";
          const tone = status === "online" ? "success" : status === "warning" ? "warning" : "destructive";
          return (
            <Card key={c.key}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <c.icon className="h-4 w-4 text-muted-foreground" /> {c.label}
                </CardTitle>
                <Badge variant={tone === "success" ? "default" : tone === "warning" ? "secondary" : "destructive"}>
                  {status === "online" ? t("online") : status === "warning" ? t("warning") : t("offline")}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">{row?.message ?? "—"}</p>
                {row?.updated_at && <p className="mt-1 text-xs text-muted-foreground">Updated {new Date(row.updated_at).toLocaleString()}</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
