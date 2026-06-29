import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLatestSensor, useSettings } from "@/lib/queries";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import {
  Droplets,
  Thermometer,
  CloudRain,
  Waves,
  Power,
  Sprout,
  Gauge,
  Activity,
  ShieldCheck,
  Camera,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { t } = useI18n();
  const { data: latest } = useLatestSensor();
  const { data: settings } = useSettings();

  const { data: counts } = useQuery({
    queryKey: ["dashboard-counts"],
    queryFn: async () => {
      const [irr, sensors] = await Promise.all([
        supabase.from("irrigation_logs").select("water_liters", { count: "exact" }),
        supabase.from("system_status").select("*").eq("status", "online"),
      ]);
      const totalLiters = (irr.data ?? []).reduce((a, r: { water_liters: number | null }) => a + (r.water_liters ?? 0), 0);
      return {
        totalIrrigations: irr.count ?? 0,
        waterSaved: totalLiters,
        activeSensors: sensors.data?.length ?? 0,
      };
    },
    refetchInterval: 30000,
  });

  const { data: lastIrr } = useQuery({
    queryKey: ["last-irr"],
    queryFn: async () => {
      const { data } = await supabase.from("irrigation_logs").select("*").order("started_at", { ascending: false }).limit(1).maybeSingle();
      return data;
    },
  });

  const { data: animalCount } = useQuery({
  queryKey: ["animal-count"],
  queryFn: async () => {
    const { count } = await supabase
      .from("animal_detections")
      .select("*", { count: "exact", head: true });

    return count ?? 0;
  },
});

  const threshold = settings?.moisture_threshold ?? 35;
  const needsWater = (latest?.soil_moisture ?? 100) < Number(threshold);
  const pumpOn = lastIrr && !lastIrr.ended_at;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t("dashboard")}</h1>
        <p className="text-sm text-muted-foreground">{t("tagline")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard tone="primary" title={t("soilMoisture")} value={fmt(latest?.soil_moisture, "%")} icon={Sprout} hint={`${t("moistureThreshold")}: ${threshold}%`} />
        <StatCard tone="warning" title={t("temperature")} value={fmt(latest?.temperature, "°C")} icon={Thermometer} />
        <StatCard tone="default" title={t("humidity")} value={fmt(latest?.humidity, "%")} icon={Droplets} />
        <StatCard tone={latest?.rain_detected ? "primary" : "default"} title={t("rainStatus")} value={latest?.rain_detected == null ? "—" : latest.rain_detected ? "Yes" : "No"} icon={CloudRain} />

        <StatCard tone="default" title={t("waterTank")} value={fmt(latest?.water_level, "%")} icon={Waves} />
        <StatCard tone={pumpOn ? "success" : "default"} title={t("pumpStatus")} value={pumpOn ? t("on") : t("off")} icon={Power} />
        <StatCard
  tone="primary"
  title="Animal Detection"
  value={animalCount ?? 0}
  icon={Camera}
  hint="Detected Animals"
/>
        <StatCard tone={needsWater ? "destructive" : "success"} title={t("irrigationRecommendation")} value={needsWater ? t("irrigationNeeded") : t("soilOk")} icon={ShieldCheck} />
        
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">{t("recommendation")}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric icon={Activity} label={t("totalIrrigations")} value={counts?.totalIrrigations ?? 0} />
          <Metric icon={Droplets} label={t("waterSaved")} value={`${(counts?.waterSaved ?? 0).toFixed(0)} L`} />

<Metric icon={Gauge} label={t("activeSensors")} value={counts?.activeSensors ?? 0} />

<Metric
  icon={Camera}
  label="Animals Detected"
  value={animalCount ?? 0}
/>
        </CardContent>
      </Card>

      {!latest && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            <Sprout className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
            {t("noData")}
            <div className="mt-2"><Badge variant="secondary">Ready for ESP32 / Flask integration</Badge></div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: typeof Activity; label: string; value: number | string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-background p-3">
      <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-lg font-semibold">{value}</div>
      </div>
    </div>
  );
}

function fmt(v: number | null | undefined, suffix = "") {
  if (v == null) return "—";
  return `${Number(v).toFixed(1)}${suffix}`;
}
