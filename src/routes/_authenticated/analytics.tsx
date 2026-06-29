import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line } from "recharts";

export const Route = createFileRoute("/_authenticated/analytics")({
  component: Analytics,
});

type Range = "daily" | "weekly" | "monthly";

function rangeStart(range: Range) {
  const d = new Date();
  if (range === "daily") d.setHours(d.getHours() - 24);
  else if (range === "weekly") d.setDate(d.getDate() - 7);
  else d.setMonth(d.getMonth() - 1);
  return d.toISOString();
}

function Analytics() {
  const { t } = useI18n();
  const [range, setRange] = useState<Range>("weekly");
  const since = rangeStart(range);

  const { data: sensors } = useQuery({
    queryKey: ["analytics-sensors", range],
    queryFn: async () => (await supabase.from("sensor_data").select("*").gte("recorded_at", since).order("recorded_at")).data ?? [],
  });
  const { data: irr } = useQuery({
    queryKey: ["analytics-irr", range],
    queryFn: async () => (await supabase.from("irrigation_logs").select("*").gte("started_at", since).order("started_at")).data ?? [],
  });

  const sensorRows = (sensors ?? []).map((r) => ({
    t: new Date(r.recorded_at).toLocaleDateString(),
    soil: r.soil_moisture, temp: r.temperature, hum: r.humidity,
  }));
  const irrByDay = aggregate(irr ?? [], (r) => new Date(r.started_at).toLocaleDateString(), (r) => Number(r.water_liters ?? 0));

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("analytics")}</h1>
      <Tabs value={range} onValueChange={(v) => setRange(v as Range)}>
        <TabsList>
          <TabsTrigger value="daily">{t("daily")}</TabsTrigger>
          <TabsTrigger value="weekly">{t("weekly")}</TabsTrigger>
          <TabsTrigger value="monthly">{t("monthly")}</TabsTrigger>
        </TabsList>
        <TabsContent value={range} className="space-y-4 pt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Chart title={t("soilMoisture")}>
              <AreaChart data={sensorRows}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="t" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
                <Area type="monotone" dataKey="soil" stroke="hsl(var(--chart-1))" fill="hsl(var(--chart-1))" fillOpacity={0.3}/>
              </AreaChart>
            </Chart>
            <Chart title={t("temperature")}>
              <LineChart data={sensorRows}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="t" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
                <Line type="monotone" dataKey="temp" stroke="hsl(var(--chart-3))" />
              </LineChart>
            </Chart>
            <Chart title={t("humidity")}>
              <LineChart data={sensorRows}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="t" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
                <Line type="monotone" dataKey="hum" stroke="hsl(var(--chart-2))" />
              </LineChart>
            </Chart>
            <Chart title={t("waterUsage")}>
              <BarChart data={irrByDay}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="key" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
                <Bar dataKey="value" fill="hsl(var(--chart-1))" />
              </BarChart>
            </Chart>
            <Chart title={t("totalIrrigations")}>
              <BarChart data={aggregate(irr ?? [], (r) => new Date(r.started_at).toLocaleDateString(), () => 1)}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="key" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
                <Bar dataKey="value" fill="hsl(var(--chart-4))" />
              </BarChart>
            </Chart>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function aggregate<T>(rows: T[], keyFn: (r: T) => string, valFn: (r: T) => number) {
  const m = new Map<string, number>();
  rows.forEach((r) => m.set(keyFn(r), (m.get(keyFn(r)) ?? 0) + valFn(r)));
  return Array.from(m.entries()).map(([key, value]) => ({ key, value }));
}

function Chart({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <Card><CardHeader><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
      <CardContent className="h-64"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></CardContent>
    </Card>
  );
}
