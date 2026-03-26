import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Brain, GraduationCap, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useSaveProfile } from "../hooks/useQueries";

interface LoginPageProps {
  showProfileSetup?: boolean;
}

export default function LoginPage({
  showProfileSetup = false,
}: LoginPageProps) {
  const { login, isLoggingIn } = useInternetIdentity();
  const saveProfile = useSaveProfile();

  const [name, setName] = useState("");
  const [role, setRole] = useState("admin");

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      toast.error("Please enter your name");
      return;
    }
    try {
      await saveProfile.mutateAsync({ name: name.trim(), role });
      toast.success("Profile saved!");
    } catch {
      toast.error("Failed to save profile");
    }
  };

  return (
    <div
      className="min-h-screen flex"
      style={{ background: "oklch(0.22 0.04 252)" }}
    >
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-center items-center w-1/2 p-12">
        <div className="max-w-sm text-center space-y-8">
          <div className="w-20 h-20 rounded-2xl bg-primary flex items-center justify-center mx-auto shadow-xl">
            <GraduationCap className="w-10 h-10 text-white" />
          </div>
          <div>
            <h1 className="font-display text-4xl font-bold text-white mb-3">
              AttendAI
            </h1>
            <p className="text-white/60 text-lg leading-relaxed">
              AI-powered attendance management for modern colleges
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 text-left">
            {[
              {
                icon: "📊",
                title: "Smart Analytics",
                desc: "Real-time insights",
              },
              { icon: "🤖", title: "AI Insights", desc: "Pattern detection" },
              {
                icon: "📅",
                title: "Auto Records",
                desc: "Date & time stamped",
              },
              { icon: "📋", title: "CSV Reports", desc: "Export anytime" },
            ].map((f) => (
              <div
                key={f.title}
                className="rounded-xl p-4"
                style={{ background: "oklch(0.3 0.05 255)" }}
              >
                <div className="text-2xl mb-2">{f.icon}</div>
                <p className="text-white font-semibold text-sm">{f.title}</p>
                <p className="text-white/50 text-xs">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="w-full max-w-md shadow-2xl border-0">
          <CardHeader className="text-center pb-2">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center mx-auto mb-4 lg:hidden">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <CardTitle className="font-display text-2xl">
              {showProfileSetup
                ? "Complete Your Profile"
                : "Welcome to AttendAI"}
            </CardTitle>
            <CardDescription>
              {showProfileSetup
                ? "Tell us a bit about yourself to get started"
                : "Sign in with Internet Identity to continue"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {showProfileSetup ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="name" data-ocid="profile.name.input">
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    data-ocid="profile.name.input"
                    placeholder="e.g. Dr. Sarah Mitchell"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger data-ocid="profile.role.select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="teacher">Teacher</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  data-ocid="profile.submit_button"
                  className="w-full"
                  onClick={handleSaveProfile}
                  disabled={saveProfile.isPending}
                >
                  {saveProfile.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Get Started
                </Button>
              </>
            ) : (
              <>
                <div className="rounded-lg p-4 bg-accent/50 border border-border">
                  <div className="flex items-center gap-3">
                    <Brain className="w-5 h-5 text-primary shrink-0" />
                    <p className="text-sm text-foreground/80">
                      Secure, decentralized authentication — no passwords
                      needed.
                    </p>
                  </div>
                </div>
                <Button
                  data-ocid="login.primary_button"
                  className="w-full h-11 text-base font-semibold"
                  onClick={login}
                  disabled={isLoggingIn}
                >
                  {isLoggingIn && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {isLoggingIn
                    ? "Connecting..."
                    : "Sign In with Internet Identity"}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Your identity is secured by the Internet Computer blockchain.
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
