"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trackEvent } from "@/lib/analytics";
import { Camera, Check, X, ArrowLeft, Loader2 } from "lucide-react";
import { CATEGORY_EMOJI, type ScannedItem } from "@/lib/types";

type Phase = "capture" | "scanning" | "results" | "saving";

export default function ScanPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [phase, setPhase] = useState<Phase>("capture");
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedFrames, setCapturedFrames] = useState<string[]>([]);
  const [items, setItems] = useState<ScannedItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      trackEvent("pantry_scan_started");
    } catch {
      setError("Unable to access camera. Please grant camera permission and try again.");
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video) return null;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.7);
  }, []);

  const handleCapture = useCallback(async () => {
    setPhase("scanning");
    const frames: string[] = [];

    // Capture 3 frames over ~3 seconds
    for (let i = 0; i < 3; i++) {
      const frame = captureFrame();
      if (frame) frames.push(frame);
      if (i < 2) await new Promise((r) => setTimeout(r, 1000));
    }

    stopCamera();
    setCapturedFrames(frames);

    if (frames.length === 0) {
      setError("Could not capture any frames. Please try again.");
      setPhase("capture");
      return;
    }

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images: frames }),
      });

      if (!res.ok) {
        throw new Error("Scan failed");
      }

      const data = await res.json();
      const scannedItems: ScannedItem[] = (data.items || []).map((item: ScannedItem) => ({
        ...item,
        selected: true,
      }));

      setItems(scannedItems);
      setPhase("results");
      trackEvent("pantry_scan_completed", { items_found: scannedItems.length });
    } catch {
      setError("Remy couldn't process the scan. Please try again.");
      setPhase("capture");
    }
  }, [captureFrame, stopCamera]);

  const toggleItem = (index: number) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, selected: !item.selected } : item))
    );
  };

  const handleSave = async () => {
    setPhase("saving");
    const selectedItems = items.filter((i) => i.selected);

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/signin"); return; }

      const rows = selectedItems.map((item) => ({
        user_id: user.id,
        name: item.name,
        brand: item.brand,
        quantity: item.estimated_quantity,
        unit: item.unit,
        fill_level: item.fill_level_percent,
        category: item.category,
        last_scanned_at: new Date().toISOString(),
      }));

      const { error: insertError } = await supabase.from("pantry_items").insert(rows);
      if (insertError) throw insertError;

      trackEvent("items_added", { count: rows.length, source: "scan" });
      router.push("/dashboard");
    } catch {
      setError("Failed to save items. Please try again.");
      setPhase("results");
    }
  };

  return (
    <div className="flex flex-col min-h-dvh">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-6 pb-4">
        <button
          onClick={() => { stopCamera(); router.back(); }}
          className="p-2 -ml-2 rounded-xl hover:bg-border/50 text-foreground"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">Scan Pantry</h1>
      </div>

      {error && (
        <div className="mx-5 mb-4 p-3 rounded-xl bg-error/10 border border-error/20 text-error text-sm">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline">Dismiss</button>
        </div>
      )}

      {phase === "capture" && (
        <div className="flex-1 flex flex-col px-5">
          {!cameraActive ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                <Camera className="w-10 h-10 text-primary" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Ready to scan</h2>
              <p className="text-text-secondary mb-8 max-w-[280px]">
                Point your camera at your pantry shelves and Remy will identify what you have.
              </p>
              <Button size="lg" onClick={startCamera} className="gap-2">
                <Camera className="w-5 h-5" />
                Open camera
              </Button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              <div className="relative rounded-2xl overflow-hidden bg-black mb-4 aspect-[4/3]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 border-2 border-white/30 rounded-2xl pointer-events-none" />
                <div className="absolute bottom-3 left-0 right-0 text-center">
                  <span className="bg-black/50 text-white text-xs px-3 py-1.5 rounded-full">
                    Slowly pan across your pantry
                  </span>
                </div>
              </div>
              <Button size="lg" fullWidth onClick={handleCapture} className="gap-2">
                <Camera className="w-5 h-5" />
                Capture & scan
              </Button>
            </div>
          )}
        </div>
      )}

      {phase === "scanning" && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-5">
          <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
          <h2 className="text-xl font-bold text-foreground mb-2">Remy is looking...</h2>
          <p className="text-text-secondary">Identifying items in your pantry</p>
        </div>
      )}

      {phase === "results" && (
        <div className="flex-1 flex flex-col px-5">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-foreground mb-1">
              Found {items.length} item{items.length !== 1 ? "s" : ""}
            </h2>
            <p className="text-sm text-text-secondary">
              Uncheck anything Remy got wrong.
            </p>
          </div>

          {items.length === 0 ? (
            <Card className="flex flex-col items-center py-8 text-center">
              <span className="text-4xl mb-3">🔍</span>
              <p className="text-text-secondary mb-4">No items detected. Try scanning again.</p>
              <Button variant="outline" onClick={() => setPhase("capture")}>
                Try again
              </Button>
            </Card>
          ) : (
            <>
              <div className="space-y-2 flex-1 overflow-y-auto mb-4">
                {items.map((item, i) => (
                  <button
                    key={i}
                    onClick={() => toggleItem(i)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                      item.selected
                        ? "border-primary/30 bg-primary/5"
                        : "border-border bg-card opacity-50"
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                      item.selected ? "border-primary bg-primary" : "border-border"
                    }`}>
                      {item.selected && <Check className="w-3.5 h-3.5 text-white" />}
                    </div>
                    <span className="text-xl flex-shrink-0">
                      {CATEGORY_EMOJI[item.category] || "📦"}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">{item.name}</p>
                      {item.brand && (
                        <p className="text-xs text-text-secondary">{item.brand}</p>
                      )}
                    </div>
                    <span className="text-sm text-text-secondary flex-shrink-0">
                      {item.estimated_quantity} {item.unit !== "count" ? item.unit : ""}
                    </span>
                  </button>
                ))}
              </div>
              <div className="pb-4">
                <Button
                  size="lg"
                  fullWidth
                  onClick={handleSave}
                  disabled={!items.some((i) => i.selected)}
                >
                  Save {items.filter((i) => i.selected).length} item{items.filter((i) => i.selected).length !== 1 ? "s" : ""} to pantry
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {phase === "saving" && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-5">
          <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
          <h2 className="text-xl font-bold text-foreground mb-2">Saving to your pantry...</h2>
        </div>
      )}
    </div>
  );
}
