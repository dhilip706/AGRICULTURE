import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLatestSensor, useSensorHistory } from "@/lib/queries";
import { useI18n } from "@/lib/i18n";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart } from "recharts";
import { Thermometer, Droplets, CloudRain, Waves } from "lucide-react";

export const Route = createFileRoute("/_authenticated/environment")({
  component: Env,
});

function Env() {
  const { t } = useI18n();
  const { data: latest } = useLatestSensor();
  const { data: history } = useSensorHistory(60);

  const chartData = (history ?? []).map((r) => ({
    time: new Date(r.recorded_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    temp: r.temperature ?? null,
    hum: r.humidity ?? null,
    rain: r.rain_detected ? 1 : 0,
    water: r.water_level ?? null,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("environment")}</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Mini icon={Thermometer} label={t("temperature")} value={latest?.temperature} suffix="°C" />
        <Mini icon={Droplets} label={t("humidity")} value={latest?.humidity} suffix="%" />
        <Mini icon={CloudRain} label={t("rainStatus")} value={latest?.rain_detected == null ? null : latest.rain_detected ? 1 : 0} format={(v) => v ? "Yes" : "No"} />
        <Mini icon={Waves} label={t("waterTank")} value={latest?.water_level} suffix="%" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title={t("temperature")}>
          <AreaChart data={chartData}>
            <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(var(--chart-3))" stopOpacity={0.4}/><stop offset="100%" stopColor="hsl(var(--chart-3))" stopOpacity={0}/></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis dataKey="time" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
            <Area type="monotone" dataKey="temp" stroke="hsl(var(--chart-3))" fill="url(#g1)" />
          </AreaChart>
        </ChartCard>
        <ChartCard title={t("humidity")}>
          <AreaChart data={chartData}>
            <defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(var(--chart-2))" stopOpacity={0.4}/><stop offset="100%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis dataKey="time" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
            <Area type="monotone" dataKey="hum" stroke="hsl(var(--chart-2))" fill="url(#g2)" />
          </AreaChart>
        </ChartCard>
        <ChartCard title={t("rainStatus")}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis dataKey="time" fontSize={11} /><YAxis fontSize={11} domain={[0, 1]} /><Tooltip />
            <Bar dataKey="rain" fill="hsl(var(--chart-2))" />
          </BarChart>
        </ChartCard>
        <ChartCard title={t("waterTank")}>
          <AreaChart data={chartData}>
            <defs><linearGradient id="g4" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.4}/><stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0}/></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis dataKey="time" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
            <Area type="monotone" dataKey="water" stroke="hsl(var(--chart-1))" fill="url(#g4)" />
          </AreaChart>
        </ChartCard>
      </div>

      {(!history || history.length === 0) && (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">{t("noData")}</CardContent></Card>
      )}
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
      <CardContent className="h-64">
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function Mini({ icon: Icon, label, value, suffix = "", format }: { icon: React.ElementType; label: string; value: number | null | undefined; suffix?: string; format?: (v: number) => string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 py-5">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
        <div>
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="text-2xl font-bold">{value == null ? "—" : format ? format(value) : `${Number(value).toFixed(1)}${suffix}`}</div>
        </div>
      </CardContent>
    </Card>
  );
}
