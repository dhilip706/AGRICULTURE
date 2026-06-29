import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useI18n } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/profile")({
  component: Profile,
});

function Profile() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [signedAvatar, setSignedAvatar] = useState<string | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["profile-full"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data } = await supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle();
      return data;
    },
  });

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [pwd, setPwd] = useState("");

  useEffect(() => {
    if (profile) { setFullName(profile.full_name ?? ""); setPhone(profile.phone ?? ""); }
  }, [profile]);

  useEffect(() => {
    (async () => {
      if (!profile?.avatar_url) return;
      if (profile.avatar_url.startsWith("http")) { setSignedAvatar(profile.avatar_url); return; }
      const { data } = await supabase.storage.from("profile-images").createSignedUrl(profile.avatar_url, 3600);
      setSignedAvatar(data?.signedUrl ?? null);
    })();
  }, [profile]);

  async function save() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("profiles").update({ full_name: fullName, phone }).eq("id", u.user.id);
    if (error) return toast.error(error.message);
    toast.success(t("saved"));
    qc.invalidateQueries({ queryKey: ["profile-full"] });
    qc.invalidateQueries({ queryKey: ["profile-mini"] });
  }

  async function uploadAvatar(file: File) {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const path = `${u.user.id}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("profile-images").upload(path, file, { upsert: true });
    if (error) return toast.error(error.message);
    await supabase.from("profiles").update({ avatar_url: path }).eq("id", u.user.id);
    toast.success("Photo updated");
    qc.invalidateQueries({ queryKey: ["profile-full"] });
    qc.invalidateQueries({ queryKey: ["profile-mini"] });
  }

  async function changePassword() {
    if (pwd.length < 6) return toast.error("Min 6 characters");
    const { error } = await supabase.auth.updateUser({ password: pwd });
    if (error) return toast.error(error.message);
    setPwd("");
    toast.success("Password updated");
  }

  async function deleteAccount() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    // Profile + related rows cascade via FK. Auth user removal requires admin; sign out + delete profile.
    await supabase.from("profiles").delete().eq("id", u.user.id);
    await supabase.auth.signOut();
    toast.success("Account data removed");
    navigate({ to: "/" });
  }

  const initials = (profile?.full_name || profile?.email || "U").slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("profile")}</h1>

      <Card>
        <CardHeader><CardTitle className="text-base">{t("profile")}</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={signedAvatar ?? undefined} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden"
                onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
              <Button variant="outline" onClick={() => fileRef.current?.click()}>{t("uploadPhoto")}</Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("fullName")}</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("email")}</Label>
              <Input value={profile?.email ?? ""} disabled />
            </div>
            <div className="space-y-2">
              <Label>{t("phone")}</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <Button onClick={save}>{t("save")}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{t("changePassword")}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Input type="password" placeholder="New password" value={pwd} onChange={(e) => setPwd(e.target.value)} className="max-w-sm" />
          <Button onClick={changePassword}>{t("save")}</Button>
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader><CardTitle className="text-base text-destructive">{t("deleteAccount")}</CardTitle></CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="destructive">{t("deleteAccount")}</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("deleteAccount")}?</AlertDialogTitle>
                <AlertDialogDescription>This will permanently remove your profile and farm data.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                <AlertDialogAction onClick={deleteAccount}>{t("delete")}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}
