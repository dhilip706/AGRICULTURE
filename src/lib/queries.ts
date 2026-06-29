import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";

export type SensorRow = {
  id: string;
  soil_moisture: number | null;
  temperature: number | null;
  humidity: number | null;
  rain_detected: boolean | null;
  water_level: number | null;
  recorded_at: string;
  device_id: string | null;
};

export function useLatestSensor() {
  const q = useQuery({
    queryKey: ["sensor-latest"],
    queryFn: async (): Promise<SensorRow | null> => {
      const { data } = await supabase
        .from("sensor_data")
        .select("*")
        .order("recorded_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return (data as SensorRow) ?? null;
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel("sensor_latest")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "sensor_data" }, () => q.refetch())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [q]);

  return q;
}

export function useSensorHistory(limit = 50) {
  const q = useQuery({
    queryKey: ["sensor-history", limit],
    queryFn: async (): Promise<SensorRow[]> => {
      const { data } = await supabase
        .from("sensor_data")
        .select("*")
        .order("recorded_at", { ascending: false })
        .limit(limit);
      return ((data ?? []) as SensorRow[]).reverse();
    },
  });
  useEffect(() => {
    const ch = supabase
      .channel("sensor_history")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "sensor_data" }, () => q.refetch())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [q]);
  return q;
}

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data } = await supabase.from("settings").select("*").eq("user_id", u.user.id).maybeSingle();
      if (data) return data;
      const { data: created } = await supabase
        .from("settings")
        .insert({ user_id: u.user.id })
        .select()
        .single();
      return created;
    },
  });
}
