"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import {
  EnvelopeSimpleIcon,
  PulseIcon,
  ShieldWarningIcon,
  SlidersHorizontalIcon,
  SpinnerGapIcon,
  UserIcon,
} from "@phosphor-icons/react";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useHaptics } from "@/components/haptics/HapticsProvider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "../../../../convex/_generated/api";

export default function SettingsPage() {
  const trigger = useHaptics();
  const router = useRouter();
  const { signOut } = useClerk();
  const { user, isLoaded: isClerkLoaded } = useUser();
  const currentUser = useQuery(api.users.getCurrentUser);

  const updateUserSettings = useMutation(api.users.updateUser);
  const purgeAccountData = useMutation(api.users.decommissionAccount);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDecommissioning, setIsDecommissioning] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);

  const [systemUpdates, setSystemUpdates] = useState(true);
  const [usageAlerts, setUsageAlerts] = useState(true);
  const [securityLogs, setSecurityLogs] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(false);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || "");
      setLastName(user.lastName || "");
    }
  }, [user]);

  useEffect(() => {
    if (currentUser) {
      setSystemUpdates(currentUser.systemUpdates ?? true);
      setUsageAlerts(currentUser.usageAlerts ?? true);
      setSecurityLogs(currentUser.securityLogs ?? true);
      setHapticsEnabled(currentUser.useHaptics ?? false);
    }
  }, [currentUser]);

  useEffect(() => {
    const start = Date.now();
    fetch("/favicon.ico", { method: "HEAD" })
      .then((res) => setLatency(res.ok ? Date.now() - start : null))
      .catch(() => setLatency(null));
  }, []);

  const hasChanges = Boolean(
    (user &&
      (firstName !== (user.firstName || "") ||
        lastName !== (user.lastName || ""))) ||
      (currentUser &&
        (systemUpdates !== (currentUser.systemUpdates ?? true) ||
          usageAlerts !== (currentUser.usageAlerts ?? true) ||
          securityLogs !== (currentUser.securityLogs ?? true) ||
          hapticsEnabled !== (currentUser.useHaptics ?? false))),
  );

  const handleCommitChanges = async () => {
    if (!user) return;
    trigger("nudge");
    setIsUpdating(true);
    try {
      const nameChanged =
        firstName !== (user.firstName || "") ||
        lastName !== (user.lastName || "");

      if (nameChanged) {
        await user.update({
          firstName,
          lastName,
        });
      }

      const fullName = `${firstName} ${lastName}`.trim();
      await updateUserSettings({
        name: fullName || undefined,
        systemUpdates,
        usageAlerts,
        securityLogs,
        useHaptics: hapticsEnabled,
      });

      trigger("success");
      toast.success("Settings saved", {
        description: "Your preferences have been updated.",
      });
    } catch (error: unknown) {
      trigger("error");
      console.error(error);
      const message =
        error instanceof Error ? error.message : "Could not save settings.";
      toast.error("Update failed", {
        description: message,
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDecommission = async () => {
    trigger("error");
    setIsDecommissioning(true);
    const toastId = toast.loading("Deleting your account...");
    try {
      await purgeAccountData();

      if (user) {
        await user.delete();
      }

      toast.success("Account deleted", {
        id: toastId,
        description: "Your account and audio data have been removed.",
      });

      await signOut();
      router.push("/");
    } catch (error: unknown) {
      console.error(error);
      const message =
        error instanceof Error
          ? error.message
          : "Session expired. Please sign in again and retry.";
      toast.error("Deletion failed", {
        id: toastId,
        description: message,
      });
    } finally {
      setIsDecommissioning(false);
    }
  };

  if (!isClerkLoaded || currentUser === undefined) {
    return (
      <div className="min-h-full px-4 py-5 sm:px-8 sm:py-8 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-[1280px] space-y-5 sm:space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48 rounded-xl" />
            <Skeleton className="h-4 w-72 max-w-full rounded-xl" />
          </div>
          <div className="grid lg:grid-cols-12 gap-4 sm:gap-5">
            <Skeleton className="lg:col-span-8 h-80 rounded-[22px]" />
            <Skeleton className="lg:col-span-4 h-60 rounded-[22px]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full px-4 py-5 sm:px-8 sm:py-8 lg:px-10 lg:py-8">
      <div className="mx-auto max-w-[1280px] space-y-5 sm:space-y-6 animate-editorial-enter min-w-0">
        <header className="space-y-1 min-w-0">
          <h1 className="font-serif font-normal text-[1.95rem] sm:text-[2.3rem] tracking-[-0.03em] leading-[1.08] text-foreground">
            Account Settings
          </h1>
          <p className="text-[13px] text-muted-foreground max-w-xl leading-relaxed">
            Manage your profile details, studio notifications, and account
            lifecycle.
          </p>
        </header>

        <Tabs defaultValue="profile" className="w-full space-y-4 sm:space-y-5">
          <TabsList className="bg-card border border-border p-1 rounded-xl h-10 sm:h-11 w-full sm:w-auto">
            <TabsTrigger
              value="profile"
              className="flex-1 sm:flex-initial rounded-lg px-4 h-8 text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2 transition-all"
            >
              <UserIcon className="size-3.5 shrink-0" />
              Profile
            </TabsTrigger>
            <TabsTrigger
              value="appearance"
              className="flex-1 sm:flex-initial rounded-lg px-4 h-8 text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2 transition-all"
            >
              <SlidersHorizontalIcon className="size-3.5 shrink-0" />
              Preferences
            </TabsTrigger>
          </TabsList>

          <div className="grid lg:grid-cols-12 gap-4 sm:gap-5 items-start">
            <div className="lg:col-span-8 space-y-4 sm:space-y-5 min-w-0">
              <TabsContent
                value="profile"
                className="m-0 space-y-4 sm:space-y-5 outline-none"
              >
                <section className="bento-card p-5 sm:p-6 space-y-5 min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0">
                      <UserIcon weight="bold" className="size-4" />
                    </span>
                    <h2 className="font-serif font-normal text-lg tracking-[-0.02em] text-foreground">
                      Personal information
                    </h2>
                  </div>

                  <div className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label
                          htmlFor="firstName"
                          className="text-xs font-medium text-foreground"
                        >
                          First Name
                        </Label>
                        <Input
                          id="firstName"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="bg-secondary/75 border-0 h-11 rounded-xl px-4 text-sm shadow-none"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label
                          htmlFor="lastName"
                          className="text-xs font-medium text-foreground"
                        >
                          Last Name
                        </Label>
                        <Input
                          id="lastName"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="bg-secondary/75 border-0 h-11 rounded-xl px-4 text-sm shadow-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="email"
                        className="text-xs font-medium text-foreground"
                      >
                        Email Address
                      </Label>
                      <div className="relative">
                        <EnvelopeSimpleIcon className="absolute right-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                        <Input
                          id="email"
                          type="email"
                          disabled
                          value={user?.primaryEmailAddress?.emailAddress || ""}
                          className="bg-secondary/50 border-0 h-11 rounded-xl px-4 text-muted-foreground text-sm pr-11 shadow-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border flex flex-wrap items-center justify-end gap-3">
                    {hasChanges && !isUpdating && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5 animate-panel-swap">
                        <span className="size-1.5 rounded-full bg-primary animate-tally-pulse" />
                        Unsaved changes
                      </span>
                    )}
                    <Button
                      onClick={handleCommitChanges}
                      disabled={isUpdating || !hasChanges}
                      className="rounded-xl h-10 px-6 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs cursor-pointer"
                    >
                      {isUpdating ? (
                        <>
                          <SpinnerGapIcon className="size-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </Button>
                  </div>
                </section>

                <section className="bento-card p-5 sm:p-6 space-y-4 min-w-0">
                  <div className="flex items-center gap-2.5 text-destructive">
                    <span className="flex size-8 items-center justify-center rounded-xl bg-destructive/10 text-destructive shrink-0">
                      <ShieldWarningIcon weight="bold" className="size-4" />
                    </span>
                    <h2 className="font-serif font-normal text-lg tracking-[-0.02em]">
                      Delete account
                    </h2>
                  </div>

                  <p className="text-[13px] text-muted-foreground leading-relaxed max-w-2xl">
                    Deleting your account permanently removes your voice
                    profiles, generated audio files, and preferences. This
                    cannot be undone.
                  </p>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="destructive"
                        disabled={isDecommissioning}
                        className="rounded-xl h-10 px-6 font-medium text-xs cursor-pointer"
                      >
                        {isDecommissioning
                          ? "Deleting Data..."
                          : "Delete Account"}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-card border-border rounded-2xl max-w-md">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-base font-semibold text-destructive flex items-center gap-2">
                          <ShieldWarningIcon className="size-4 shrink-0" />
                          Confirm Deletion
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed pt-2">
                          All your data, generated audio files, and personal
                          settings will be permanently deleted.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter className="mt-4">
                        <AlertDialogCancel className="rounded-xl h-9 px-4 text-xs font-medium">
                          Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleDecommission}
                          className="rounded-xl h-9 px-4 text-xs font-medium bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                        >
                          Confirm Deletion
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </section>
              </TabsContent>

              <TabsContent
                value="appearance"
                className="m-0 space-y-4 sm:space-y-5 outline-none"
              >
                <section className="bento-card p-5 sm:p-6 space-y-5 min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0">
                      <SlidersHorizontalIcon weight="bold" className="size-4" />
                    </span>
                    <h2 className="font-serif font-normal text-lg tracking-[-0.02em] text-foreground">
                      Notifications &amp; haptics
                    </h2>
                  </div>

                  <div className="space-y-2.5">
                    {[
                      {
                        label: "System Updates",
                        desc: "Receive updates about new models and studio features.",
                        checked: systemUpdates,
                        onChange: setSystemUpdates,
                      },
                      {
                        label: "Usage Alerts",
                        desc: "Receive notices about character credit usage.",
                        checked: usageAlerts,
                        onChange: setUsageAlerts,
                      },
                      {
                        label: "Security Logs",
                        desc: "Receive alerts about unusual sign-ins or changes.",
                        checked: securityLogs,
                        onChange: setSecurityLogs,
                      },
                      {
                        label: "Haptic Feedback",
                        desc: "Tactile confirmation taps on supported devices.",
                        checked: hapticsEnabled,
                        onChange: setHapticsEnabled,
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="bento-row flex items-center justify-between gap-4 p-4 min-w-0"
                      >
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <Label className="text-[13.5px] font-medium text-foreground block">
                            {item.label}
                          </Label>
                          <p className="text-xs text-muted-foreground leading-snug">
                            {item.desc}
                          </p>
                        </div>
                        <Switch
                          checked={item.checked}
                          onCheckedChange={item.onChange}
                          className="shrink-0"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-border flex flex-wrap items-center justify-end gap-3">
                    {hasChanges && !isUpdating && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5 animate-panel-swap">
                        <span className="size-1.5 rounded-full bg-primary animate-tally-pulse" />
                        Unsaved changes
                      </span>
                    )}
                    <Button
                      onClick={handleCommitChanges}
                      disabled={isUpdating || !hasChanges}
                      className="rounded-xl h-10 px-6 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs cursor-pointer"
                    >
                      {isUpdating ? (
                        <>
                          <SpinnerGapIcon className="size-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Save Preferences"
                      )}
                    </Button>
                  </div>
                </section>
              </TabsContent>
            </div>

            {/* Right Support & Status Rail */}
            <aside className="lg:col-span-4 space-y-4 sm:space-y-5 min-w-0">
              <section className="bento-card p-5 sm:p-6 space-y-4 min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0">
                    <EnvelopeSimpleIcon weight="bold" className="size-4" />
                  </span>
                  <h2 className="font-serif font-normal text-lg tracking-[-0.02em] text-foreground">
                    Need help?
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Reach out anytime if you run into synthesis issues or have
                  questions about your account.
                </p>
                <Button
                  variant="outline"
                  onClick={() => router.push("/app/support")}
                  className="w-full h-10 rounded-xl bg-secondary/80 border-0 hover:bg-primary hover:text-primary-foreground text-foreground text-xs font-medium transition-colors cursor-pointer"
                >
                  <EnvelopeSimpleIcon className="size-3.5 mr-2" />
                  Contact Support
                </Button>
              </section>

              <section className="bento-card p-5 sm:p-6 space-y-4 min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0">
                    <PulseIcon weight="bold" className="size-4" />
                  </span>
                  <h2 className="font-serif font-normal text-lg tracking-[-0.02em] text-foreground">
                    Connection
                  </h2>
                </div>
                <div className="space-y-2.5 text-xs">
                  <div className="bento-row px-4 py-2.5 flex justify-between items-center gap-2">
                    <span className="text-muted-foreground">Origin Probe</span>
                    <span className="font-mono font-semibold text-foreground">
                      {latency !== null ? "Reachable" : "Checking..."}
                    </span>
                  </div>
                  <div className="bento-row px-4 py-2.5 flex justify-between items-center gap-2">
                    <span className="text-muted-foreground">Latency</span>
                    <span className="font-mono font-semibold text-foreground tabular-nums">
                      {latency !== null ? `${latency}ms` : "Checking..."}
                    </span>
                  </div>
                  <div className="bento-row px-4 py-2.5 flex justify-between items-center gap-2">
                    <span className="text-muted-foreground">Sync</span>
                    <span className="rounded-lg bg-primary px-2.5 py-0.5 text-[10.5px] font-medium text-primary-foreground">
                      {currentUser ? "Connected" : "Connecting"}
                    </span>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
