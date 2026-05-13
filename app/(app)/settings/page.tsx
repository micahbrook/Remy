"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trackEvent } from "@/lib/analytics";
import { ArrowLeft, LogOut, Trash2, User, ChevronRight } from "lucide-react";
import type { UserProfile } from "@/lib/types";

const DIETARY_LABELS: Record<string, string> = {
  Vegetarian: "Vegetarian",
  Vegan: "Vegan",
  "Gluten-free": "Gluten-free",
  "Dairy-free": "Dairy-free",
  "Nut allergy": "Nut allergy",
};

export default function SettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/signin"); return; }

      const { data } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();

      if (data) setProfile(data as UserProfile);
      setLoading(false);
    };
    load();
  }, [router]);

  const handleSignOut = async () => {
    const supabase = createClient();
    trackEvent("signed_out");
    await supabase.auth.signOut();
    router.push("/signin");
  };

  const handleClearPantry = async () => {
    if (!confirm("Are you sure you want to clear your entire pantry? This cannot be undone.")) return;
    setClearing(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase.from("pantry_items").delete().eq("user_id", user.id);
      trackEvent("pantry_cleared");
      setClearing(false);
    } catch {
      setClearing(false);
    }
  };

  return (
    <div className="flex flex-col min-h-dvh">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-6 pb-4">
        <button
          onClick={() => router.back()}
          className="p-2 -ml-2 rounded-xl hover:bg-border/50 text-foreground"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">Settings</h1>
      </div>

      <div className="px-5 space-y-6 pb-8">
        {/* Profile Section */}
        <div>
          <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">
            Account
          </h2>
          {loading ? (
            <Skeleton className="h-20 w-full rounded-xl" />
          ) : profile ? (
            <Card className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <User className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground truncate">
                  {profile.name || "User"}
                </p>
                <p className="text-sm text-text-secondary truncate">
                  {profile.email}
                </p>
              </div>
            </Card>
          ) : null}
        </div>

        {/* Preferences Section */}
        <div>
          <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">
            Preferences
          </h2>
          <div className="space-y-2">
            {loading ? (
              <>
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </>
            ) : profile ? (
              <>
                <Card className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground text-sm">Household</p>
                    <p className="text-xs text-text-secondary">
                      {profile.household_type === "single" ? "Just me" :
                       profile.household_type === "couple" ? "Me + partner" :
                       profile.household_type === "family" ? "Family with kids" :
                       "Shared house"} ({profile.household_size} {profile.household_size === 1 ? "person" : "people"})
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-secondary" />
                </Card>

                <Card className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground text-sm">Dietary needs</p>
                    <p className="text-xs text-text-secondary">
                      {profile.dietary_restrictions.length > 0
                        ? profile.dietary_restrictions
                            .map((d) => DIETARY_LABELS[d] || d)
                            .join(", ")
                        : "No restrictions"}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-secondary" />
                </Card>

                <Card className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground text-sm">Primary goal</p>
                    <p className="text-xs text-text-secondary">
                      {profile.primary_goal === "save_money" ? "Save money" :
                       profile.primary_goal === "reduce_waste" ? "Reduce food waste" :
                       profile.primary_goal === "eat_healthy" ? "Eat healthier" :
                       "Save time"}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-secondary" />
                </Card>
              </>
            ) : null}
          </div>
        </div>

        {/* Danger Zone */}
        <div>
          <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">
            Data
          </h2>
          <div className="space-y-2">
            <button
              onClick={handleClearPantry}
              disabled={clearing}
              className="w-full flex items-center gap-3 p-4 rounded-xl border border-border bg-card text-left hover:border-error/30 transition-colors"
            >
              <Trash2 className="w-5 h-5 text-error flex-shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-foreground text-sm">Clear pantry</p>
                <p className="text-xs text-text-secondary">Remove all pantry items</p>
              </div>
            </button>
          </div>
        </div>

        {/* Sign Out */}
        <Button
          variant="outline"
          fullWidth
          size="lg"
          onClick={handleSignOut}
          className="gap-2 text-error border-error/20 hover:bg-error/5"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </Button>

        <p className="text-center text-xs text-text-secondary pt-2">
          Remy v1.0
        </p>
      </div>
    </div>
  );
}
