import { createFileRoute } from "@tanstack/react-router";
import { useSettings } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n, type Lang } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({
  component: Settings,
});

function Settings() {
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme } = useTheme();
  const { data: settings } = useSettings();
  const qc = useQueryClient();
  const [threshold, setThreshold] = useState(35);
  const [auto, setAuto] = useState(true);
  const [notif, setNotif] = useState(true);

  useEffect(() => {
    if (settings) {
      setThreshold(Number(settings.moisture_threshold));
      setAuto(settings.automation_enabled);
      setNotif(settings.notifications_enabled);
    }
  }, [settings]);

  async function save() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("settings").update({
      moisture_threshold: threshold, automation_enabled: auto, notifications_enabled: notif,
    }).eq("user_id", u.user.id);
    if (error) return toast.error(error.message);
    toast.success(t("saved"));
    qc.invalidateQueries({ queryKey: ["settings"] });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("settings")}</h1>

      <Card>
        <CardHeader><CardTitle>Farm Automation</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2 max-w-md">
            <div className="flex justify-between text-sm"><span>{t("moistureThreshold")}</span><span className="font-semibold">{threshold}%</span></div>
            <Slider value={[threshold]} min={0} max={100} step={1} onValueChange={(v) => setThreshold(v[0])} />
          </div>
          <Row label={t("automation")}><Switch checked={auto} onCheckedChange={setAuto} /></Row>
          <Row label={t("notificationsEnabled")}><Switch checked={notif} onCheckedChange={setNotif} /></Row>
          <Button onClick={save}>{t("save")}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <Row label={t("language")}>
            <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="hi">हिन्दी</SelectItem>
                <SelectItem value="ta">தமிழ்</SelectItem>
                <SelectItem value="te">తెలుగు</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label={t("theme")}>
            <Select value={theme} onValueChange={(v) => setTheme(v as "light" | "dark")}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="light">{t("light")}</SelectItem>
                <SelectItem value="dark">{t("dark")}</SelectItem>
              </SelectContent>
            </Select>
          </Row>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border p-3">
      <Label className="text-sm">{label}</Label>{children}
    </div>
  );
}
