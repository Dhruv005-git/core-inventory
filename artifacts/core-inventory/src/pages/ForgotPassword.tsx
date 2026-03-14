import { useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const emailSchema = z.object({ email: z.string().email("Invalid email address") });
const resetSchema = z.object({
  otp: z.string().length(6, "OTP must be 6 digits"),
  newPassword: z.string()
    .min(8, "At least 8 characters")
    .regex(/[A-Z]/, "Must contain uppercase")
    .regex(/[a-z]/, "Must contain lowercase")
    .regex(/[^A-Za-z0-9]/, "Must contain special character"),
  confirmPassword: z.string(),
}).refine(d => d.newPassword === d.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] });

export function ForgotPassword() {
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [otpDisplay, setOtpDisplay] = useState("");
  const { toast } = useToast();

  const emailForm = useForm<z.infer<typeof emailSchema>>({ resolver: zodResolver(emailSchema) });
  const resetForm = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) });

  const handleEmailSubmit = async (data: z.infer<typeof emailSchema>) => {
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.email }),
      });
      const result = await res.json();
      setEmail(data.email);
      setOtpDisplay(result.otp || "");
      setStep("reset");
      toast({ title: "OTP Generated", description: "Check the OTP displayed below to reset your password." });
    } catch {
      toast({ title: "Error", description: "Failed to send OTP. Please try again.", variant: "destructive" });
    }
  };

  const handleResetSubmit = async (data: z.infer<typeof resetSchema>) => {
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: data.otp, newPassword: data.newPassword }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      toast({ title: "Password reset", description: "Your password has been reset. You can now log in." });
      window.location.href = "/login";
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Reset failed", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <KeyRound className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Reset Password</h1>
              <p className="text-xs text-muted-foreground">
                {step === "email" ? "Enter your email to receive an OTP" : "Enter the OTP to set your new password"}
              </p>
            </div>
          </div>

          {step === "email" ? (
            <form onSubmit={emailForm.handleSubmit(handleEmailSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="email">Email Address</Label>
                <div className="relative mt-1">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="email" type="email" className="pl-9" placeholder="you@example.com" {...emailForm.register("email")} />
                </div>
                {emailForm.formState.errors.email && <p className="text-xs text-destructive mt-1">{emailForm.formState.errors.email.message}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={emailForm.formState.isSubmitting}>
                {emailForm.formState.isSubmitting ? "Sending..." : "Send OTP"}
              </Button>
            </form>
          ) : (
            <form onSubmit={resetForm.handleSubmit(handleResetSubmit)} className="space-y-4">
              {otpDisplay && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-center">
                  <p className="text-xs text-amber-600 dark:text-amber-400 mb-1 font-medium">DEMO OTP (not sent by email)</p>
                  <p className="text-2xl font-bold font-mono tracking-widest text-amber-700 dark:text-amber-300">{otpDisplay}</p>
                </div>
              )}
              <div>
                <Label>Enter OTP</Label>
                <Input className="mt-1 font-mono tracking-widest text-center" maxLength={6} placeholder="000000" {...resetForm.register("otp")} />
                {resetForm.formState.errors.otp && <p className="text-xs text-destructive mt-1">{resetForm.formState.errors.otp.message}</p>}
              </div>
              <div>
                <Label>New Password</Label>
                <Input type="password" className="mt-1" placeholder="Min 8 chars with upper, lower, special" {...resetForm.register("newPassword")} />
                {resetForm.formState.errors.newPassword && <p className="text-xs text-destructive mt-1">{resetForm.formState.errors.newPassword.message}</p>}
              </div>
              <div>
                <Label>Confirm Password</Label>
                <Input type="password" className="mt-1" placeholder="Repeat your new password" {...resetForm.register("confirmPassword")} />
                {resetForm.formState.errors.confirmPassword && <p className="text-xs text-destructive mt-1">{resetForm.formState.errors.confirmPassword.message}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={resetForm.formState.isSubmitting}>
                {resetForm.formState.isSubmitting ? "Resetting..." : "Reset Password"}
              </Button>
            </form>
          )}

          <div className="mt-6 text-center">
            <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
