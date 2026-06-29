import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Badge } from "@/components/ui/badge";

import { useI18n } from "@/lib/i18n";
import { Camera, Search } from "lucide-react";

export const Route = createFileRoute("/_authenticated/animals")({
  component: Animals,
});

type Detection = {
  id: string;
  animal_name: string;
  category: string | null;
  confidence: number | null;
  image_url: string | null;
  detected_at: string;
  status: string | null;
  location: string | null;
  verified: boolean | null;
};

const CATS = ["Farm Animal"];

function Animals() {
  const { t } = useI18n();

  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<"new" | "old" | "conf">("new");

  const [selected, setSelected] = useState<Detection | null>(null);

  const { data, refetch } = useQuery({
    queryKey: ["animals", search, cat, sort],

    queryFn: async (): Promise<Detection[]> => {
      let query = supabase
        .from("animal_detections")
        .select("*");

      if (cat !== "all") {
        query = query.eq("category", cat);
      }

      if (search) {
        query = query.ilike("animal_name", `%${search}%`);
      }

      if (sort === "conf") {
        query = query.order("confidence", {
          ascending: false,
        });
      } else {
        query = query.order("detected_at", {
          ascending: sort === "old",
        });
      }

      const { data, error } = await query.limit(50);

      if (error) {
        console.error(error);
        return [];
      }

      return data as Detection[];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("animal-live")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "animal_detections",
        },
        () => {
          refetch();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetch]);

  

  return (
    <div className="space-y-6">

      <h1 className="text-3xl font-bold">
        {t("animals")}
      </h1>

      <div className="flex flex-wrap gap-3">

        <div className="relative max-w-xs flex-1">

          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            className="pl-9"
            placeholder={t("search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

        </div>

        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>

          <SelectContent>

            <SelectItem value="all">
              {t("all")}
            </SelectItem>

            {CATS.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}

          </SelectContent>
        </Select>

        <Select
          value={sort}
          onValueChange={(v) => setSort(v as any)}
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>

          <SelectContent>

            <SelectItem value="new">
              Newest
            </SelectItem>

            <SelectItem value="old">
              Oldest
            </SelectItem>

            <SelectItem value="conf">
              Confidence
            </SelectItem>

          </SelectContent>
        </Select>
      </div>
            {data && data.length ? (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {data.map((d) => {
            const url = d.image_url;

            const badgeClass =
              Number(d.confidence) >= 0.95
                ? "bg-green-600 text-white"
                : Number(d.confidence) >= 0.90
                ? "bg-yellow-500 text-black"
                : "bg-red-600 text-white";

            return (
              <button
                key={d.id}
                onClick={() => setSelected(d)}
                className="group overflow-hidden rounded-xl border bg-card text-left transition hover:shadow-lg"
              >
                <div className="aspect-square w-full bg-muted">

                  {url ? (
                    <img
                      src={url}
                      alt={d.animal_name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full place-items-center">
                      <Camera className="h-8 w-8 text-muted-foreground/50" />
                    </div>
                  )}

                </div>

                <div className="space-y-2 p-3">

                  <div className="flex items-center justify-between">

                    <h3 className="font-semibold capitalize">
                      {d.animal_name}
                    </h3>

                    {d.confidence != null && (
                      <Badge className={badgeClass}>
                        {Math.round(Number(d.confidence) * 100)}%
                      </Badge>
                    )}

                  </div>

                  <p className="text-xs text-muted-foreground">
                    {new Date(d.detected_at).toLocaleString()}
                  </p>

                  <div className="flex items-center justify-between">

                    <Badge variant="outline">
                      {d.status ?? "Detected"}
                    </Badge>

                    <span className="text-xs text-muted-foreground">
                      {d.location ?? "Field Camera"}
                    </span>

                  </div>

                </div>

              </button>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">

            <Camera className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />

            <p className="text-muted-foreground">
              {t("noDetections")}
            </p>

          </CardContent>
        </Card>
      )}

      <Dialog
        open={!!selected}
        onOpenChange={(o) => !o && setSelected(null)}
      >
        <DialogContent className="max-w-2xl">

          <DialogHeader>
            <DialogTitle className="capitalize">
              {selected?.animal_name}
            </DialogTitle>
          </DialogHeader>

          {selected?.image_url && (
  <img
    src={selected.image_url}
                alt={selected.animal_name}
                className="w-full rounded-lg"
              />
            )}

          <div className="grid grid-cols-2 gap-4 text-sm">

            <Info
              label="Confidence"
              value={
                selected?.confidence != null
                  ? `${Math.round(Number(selected.confidence) * 100)}%`
                  : "—"
              }
            />

            <Info
              label="Category"
              value={selected?.category ?? "Farm Animal"}
            />

            <Info
              label="Status"
              value={selected?.status ?? "Detected"}
            />

            <Info
              label="Location"
              value={selected?.location ?? "Field Camera"}
            />

            <Info
              label="Verified"
              value={selected?.verified ? "Yes" : "No"}
            />

            <Info
              label="Detected At"
              value={
                selected
                  ? new Date(selected.detected_at).toLocaleString()
                  : "—"
              }
            />

          </div>

        </DialogContent>
      </Dialog>

    </div>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-xs text-muted-foreground">
        {label}
      </div>

      <div className="mt-1 font-semibold">
        {value}
      </div>
    </div>
  );
}