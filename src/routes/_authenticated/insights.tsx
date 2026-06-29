import { createFileRoute } from "@tanstack/react-router";
import { useLatestSensor, useSettings } from "@/lib/queries";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import { Lightbulb, Droplets, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/insights")({
  component: Insights,
});

function Insights() {
  const { t } = useI18n();
  const { data: latest } = useLatestSensor();
  const { data: settings } = useSettings();
  const { data: irrToday } = useQuery({
    queryKey: ["insights-irr-today"],
    queryFn: async () => {
      const s = new Date(); s.setHours(0,0,0,0);
      const { data } = await supabase.from("irrigation_logs").select("water_liters").gte("started_at", s.toISOString());
      return data ?? [];
    },
  });

  const insights: { icon: React.ElementType; tone: string; title: string; desc: string }[] = [];

  if (latest && settings) {
    if ((latest.soil_moisture ?? 100) < Number(settings.moisture_threshold)) {
      insights.push({ icon: Droplets, tone: "destructive", title: t("irrigationNeeded"),
        desc: `Soil moisture ${Number(latest.soil_moisture).toFixed(1)}% is below threshold ${settings.moisture_threshold}%.` });
    } else {
      insights.push({ icon: Droplets, tone: "success", title: t("soilOk"),
        desc: `Soil moisture ${Number(latest.soil_moisture ?? 0).toFixed(1)}% is healthy.` });
    }
    if ((latest.water_level ?? 100) < 20) {
      insights.push({ icon: AlertTriangle, tone: "warning", title: "Refill water tank", desc: `Tank at ${latest.water_level}%.` });
    }
    if (latest.rain_detected) {
      insights.push({ icon: Droplets, tone: "primary", title: "Rain detected", desc: "Consider pausing scheduled irrigation today." });
    }
  }

  const liters = (irrToday ?? []).reduce((a: number, r: { water_liters: number | null }) => a + Number(r.water_liters ?? 0), 0);
  if (liters > 0) insights.push({ icon: Droplets, tone: "default", title: "Today's water use", desc: `${liters.toFixed(1)} L used so far today.` });


  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("insights")}</h1>
      {insights.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">
          <Lightbulb className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
          {t("noData")}
        </CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {insights.map((i, idx) => (
            <Card key={idx}>
              <CardHeader className="flex flex-row items-center gap-3 space-y-0">
                <div className={`grid h-10 w-10 place-items-center rounded-lg bg-${i.tone === "default" ? "muted" : i.tone}/15 text-${i.tone === "default" ? "foreground" : i.tone}`}>
                  <i.icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">{i.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{i.desc}</CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
