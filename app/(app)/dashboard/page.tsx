"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PantryItemCard } from "@/components/PantryItemCard";
import { MessageCircle, ScanLine, ChevronRight } from "lucide-react";
import type { PantryItem, UserProfile } from "@/lib/types";

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [items, setItems] = useState<PantryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/signin"); return; }

      const [profileRes, itemsRes] = await Promise.all([
        supabase.from("users").select("*").eq("id", user.id).single(),
        supabase.from("pantry_items").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);

      if (profileRes.data) setProfile(profileRes.data as UserProfile);
      if (itemsRes.data) setItems(itemsRes.data as PantryItem[]);
      setLoading(false);
    };
    load();
  }, [router]);

  const firstName = profile?.name?.split(" ")[0] || "there";

  return (
    <div className="px-5 pt-6">
      {/* Greeting */}
      {loading ? (
        <Skeleton className="h-8 w-48 mb-6" />
      ) : (
        <h1 className="text-2xl font-bold text-foreground mb-6">
          {getGreeting()}, {firstName} 👋
        </h1>
      )}

      {/* Ask Remy hero card */}
      <Link href="/chat">
        <Card className="bg-primary p-5 mb-6 cursor-pointer hover:shadow-lg active:scale-[0.98]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Ask Remy</h2>
              <p className="text-sm text-white/70">Meal plans, recipes, shopping lists</p>
            </div>
          </div>
          <div className="bg-white/10 rounded-xl px-4 py-3 flex items-center">
            <span className="text-white/50 text-sm flex-1">What do you need?</span>
            <ChevronRight className="w-4 h-4 text-white/50" />
          </div>
        </Card>
      </Link>

      {/* Pantry section */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">Your Pantry</h2>
          {!loading && (
            <p className="text-sm text-text-secondary">
              {items.length} item{items.length !== 1 ? "s" : ""}
            </p>
          )}
        </div>
        <Link href="/scan">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ScanLine className="w-4 h-4" />
            Scan pantry
          </Button>
        </Link>
      </div>

      {/* Pantry items list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center py-10 text-center">
          <span className="text-5xl mb-4">🫙</span>
          <h3 className="font-semibold text-foreground mb-1">Your pantry is empty</h3>
          <p className="text-sm text-text-secondary mb-4 max-w-[240px]">
            Tap scan to add your first items and let Remy start helping.
          </p>
          <Link href="/scan">
            <Button size="sm" className="gap-1.5">
              <ScanLine className="w-4 h-4" />
              Scan now
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-2 pb-4">
          {items.map((item) => (
            <PantryItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
