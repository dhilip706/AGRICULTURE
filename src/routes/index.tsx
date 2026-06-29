import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Sprout, Droplets, BarChart3, ArrowRight, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/dashboard" });
  },
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-secondary/30 to-background">
      <header className="container mx-auto flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Sprout className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold">GreenFarm</span>
        </div>
        <Button asChild><Link to="/auth">Sign in</Link></Button>
      </header>

      <section className="container mx-auto px-6 pb-24 pt-16 text-center">
        <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          Smart Agriculture Platform
        </span>
        <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
          Grow more, save water, protect your land.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Real-time soil and climate monitoring built for modern farms. Connect ESP32 sensors and start making smarter decisions today.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/auth">Get started <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>

        <div className="mx-auto mt-20 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Droplets, title: "Smart Irrigation", desc: "Automate watering with soil & rain awareness." },
            { icon: Sprout, title: "Crop Climate", desc: "Track temperature, humidity & moisture trends." },
            { icon: Activity, title: "System Status", desc: "Live device health for ESP32 and sensors." },
            { icon: BarChart3, title: "Farm Analytics", desc: "Daily, weekly & monthly performance reports." },
          ].map((f) => (
            <div key={f.title} className="rounded-2xl border bg-card p-6 text-left shadow-sm">
              <f.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
