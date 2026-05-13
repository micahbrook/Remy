"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { trackEvent } from "@/lib/analytics";
import {
  HOUSEHOLD_OPTIONS,
  DIETARY_OPTIONS,
  GOAL_OPTIONS,
  type HouseholdType,
  type PrimaryGoal,
} from "@/lib/types";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [householdType, setHouseholdType] = useState<HouseholdType | null>(null);
  const [householdSize, setHouseholdSize] = useState(1);
  const [dietary, setDietary] = useState<string[]>([]);
  const [goal, setGoal] = useState<PrimaryGoal | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleDietary = (option: string) => {
    if (option === "None of these") {
      setDietary(dietary.includes("None of these") ? [] : ["None of these"]);
      return;
    }
    setDietary((prev) => {
      const filtered = prev.filter((d) => d !== "None of these");
      return filtered.includes(option)
        ? filtered.filter((d) => d !== option)
        : [...filtered, option];
    });
  };

  const handleFinish = async () => {
    if (!goal) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/signin");
        return;
      }

      await supabase.from("users").update({
        household_type: householdType || "single",
        household_size: householdSize,
        dietary_restrictions: dietary.filter((d) => d !== "None of these"),
        primary_goal: goal,
        onboarding_complete: true,
      }).eq("id", user.id);

      trackEvent("onboarding_complete", {
        household_type: householdType,
        dietary_count: dietary.length,
        primary_goal: goal,
      });

      router.push("/dashboard");
    } catch {
      setSaving(false);
    }
  };

  return (
    <div className="app-shell flex flex-col px-6 py-8">
      <ProgressBar step={step} total={3} className="mb-8" />

      {step === 1 && (
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Who are you cooking for?
          </h1>
          <p className="text-text-secondary mb-6">
            This helps Remy tailor suggestions to your household.
          </p>
          <div className="space-y-3">
            {HOUSEHOLD_OPTIONS.map((opt) => (
              <Card
                key={opt.value}
                hoverable
                selected={householdType === opt.value}
                onClick={() => {
                  setHouseholdType(opt.value);
                  setHouseholdSize(opt.size);
                }}
                className="flex items-center gap-3"
              >
                <span className="text-2xl">
                  {opt.value === "single" ? "🧑" : opt.value === "couple" ? "👫" : opt.value === "family" ? "👨‍👩‍👧‍👦" : "🏠"}
                </span>
                <span className="font-medium text-foreground">{opt.label}</span>
              </Card>
            ))}
          </div>
          <div className="mt-8">
            <Button
              fullWidth
              size="lg"
              disabled={!householdType}
              onClick={() => setStep(2)}
            >
              Continue
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Anything we should know about?
          </h1>
          <p className="text-text-secondary mb-6">
            Select any dietary needs or restrictions.
          </p>
          <div className="flex flex-wrap gap-2">
            {DIETARY_OPTIONS.map((option) => (
              <button
                key={option}
                onClick={() => toggleDietary(option)}
                className={`px-4 py-2.5 rounded-full text-sm font-medium border transition-all ${
                  dietary.includes(option)
                    ? "bg-primary text-white border-primary"
                    : "bg-card text-foreground border-border hover:border-primary/30"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
          <div className="mt-8 flex gap-3">
            <Button variant="ghost" size="lg" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button fullWidth size="lg" onClick={() => setStep(3)}>
              Continue
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            What&apos;s most important to you?
          </h1>
          <p className="text-text-secondary mb-6">
            We&apos;ll prioritize this in your recommendations.
          </p>
          <div className="space-y-3">
            {GOAL_OPTIONS.map((opt) => (
              <Card
                key={opt.value}
                hoverable
                selected={goal === opt.value}
                onClick={() => setGoal(opt.value)}
                className="flex items-center gap-3"
              >
                <span className="text-2xl">{opt.emoji}</span>
                <span className="font-medium text-foreground">{opt.label}</span>
              </Card>
            ))}
          </div>
          <div className="mt-8 flex gap-3">
            <Button variant="ghost" size="lg" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button
              fullWidth
              size="lg"
              disabled={!goal}
              loading={saving}
              onClick={handleFinish}
            >
              Get started
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
