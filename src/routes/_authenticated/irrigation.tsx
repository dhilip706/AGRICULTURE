import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLatestSensor, useSettings } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useI18n } from "@/lib/i18n";
import { Droplets, Power, Sprout } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/irrigation")({
  component: Irrigation,
});

function Irrigation() {
  const { t } = useI18n();
  const { data: latest } = useLatestSensor();
  const { data: settings } = useSettings();
  const qc = useQueryClient();
  const [threshold, setThreshold] = useState<number>(35);

  useEffect(() => { if (settings) setThreshold(Number(settings.moisture_threshold)); }, [settings]);

  const { data: logs } = useQuery({
    queryKey: ["irrigation-logs"],
    queryFn: async () => {
      const { data } = await supabase.from("irrigation_logs").select("*").order("started_at", { ascending: false }).limit(50);
      return data ?? [];
    },
    refetchInterval: 15000,
  });

  const running = logs?.find((l) => !l.ended_at) ?? null;
  const recommend = (latest?.soil_moisture ?? 100) < threshold;

  async function startPump() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("irrigation_logs").insert({ user_id: u.user.id, mode: "manual" });
    if (error) return toast.error(error.message);
    toast.success("Pump started");
    qc.invalidateQueries({ queryKey: ["irrigation-logs"] });
  }

  async function stopPump() {
    if (!running) return;
    const startedAt = new Date(running.started_at).getTime();
    const dur = Math.round((Date.now() - startedAt) / 1000);
    const liters = +(dur * 0.2).toFixed(2);
    const { error } = await supabase.from("irrigation_logs").update({
      ended_at: new Date().toISOString(), duration_seconds: dur, water_liters: liters,
    }).eq("id", running.id);
    if (error) return toast.error(error.message);
    toast.success("Pump stopped");
    qc.invalidateQueries({ queryKey: ["irrigation-logs"] });
  }

  async function saveAuto(val: boolean) {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    await supabase.from("settings").update({ automation_enabled: val }).eq("user_id", u.user.id);
    qc.invalidateQueries({ queryKey: ["settings"] });
  }

  async function saveThreshold() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    await supabase.from("settings").update({ moisture_threshold: threshold }).eq("user_id", u.user.id);
    qc.invalidateQueries({ queryKey: ["settings"] });
    toast.success(t("saved"));
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("irrigation")}</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-sm">{t("soilMoisture")}</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Sprout className="h-6 w-6 text-primary" />
              <span className="text-3xl font-bold">{latest?.soil_moisture != null ? `${Number(latest.soil_moisture).toFixed(1)}%` : "—"}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">{t("pumpStatus")}</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Power className={running ? "h-6 w-6 text-success" : "h-6 w-6 text-muted-foreground"} />
              <span className="text-3xl font-bold">{running ? t("on") : t("off")}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">{t("recommendation")}</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Droplets className={recommend ? "h-6 w-6 text-destructive" : "h-6 w-6 text-success"} />
              <span className="text-lg font-semibold">{recommend ? t("irrigationNeeded") : t("soilOk")}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Controls</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <Button onClick={startPump} disabled={!!running}>{t("manualPump")} {t("on")}</Button>
            <Button onClick={stopPump} disabled={!running} variant="outline">{t("manualPump")} {t("off")}</Button>
            <div className="flex items-center gap-3 rounded-md border px-4 py-2">
              <Label className="text-sm">{t("automaticMode")}</Label>
              <Switch checked={settings?.automation_enabled ?? true} onCheckedChange={saveAuto} />
            </div>
          </div>
          <div className="space-y-2 max-w-md">
            <div className="flex justify-between text-sm"><span>{t("moistureThreshold")}</span><span className="font-semibold">{threshold}%</span></div>
            <Slider value={[threshold]} min={0} max={100} step={1} onValueChange={(v) => setThreshold(v[0])} />
            <Button size="sm" onClick={saveThreshold}>{t("save")}</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{t("history")}</CardTitle></CardHeader>
        <CardContent>
          {logs && logs.length ? (
            <Table>
              <TableHeader><TableRow>
                <TableHead>{t("date")}</TableHead><TableHead>{t("time")}</TableHead>
                <TableHead>{t("duration")}</TableHead><TableHead>{t("waterUsage")}</TableHead>
                <TableHead>Mode</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {logs.map((l) => {
                  const d = new Date(l.started_at);
                  return (
                    <TableRow key={l.id}>
                      <TableCell>{d.toLocaleDateString()}</TableCell>
                      <TableCell>{d.toLocaleTimeString()}</TableCell>
                      <TableCell>{l.duration_seconds ? `${l.duration_seconds}s` : (l.ended_at ? "—" : "Running")}</TableCell>
                      <TableCell>{l.water_liters ? `${l.water_liters} L` : "—"}</TableCell>
                      <TableCell className="capitalize">{l.mode}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">{t("noData")}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
