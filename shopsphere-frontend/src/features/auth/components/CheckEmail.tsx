import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import { useAuth } from "@/features/auth/auth.hooks";
import { getAuthErrorMessage } from "@/features/auth/auth.utils";
import type { ApiErrorPayload } from "@/features/auth/auth.types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";

const CheckEmail = () => {
  const [searchParams] = useSearchParams();
  const { resendVerification, loading } = useAuth();

  const queryEmail = searchParams.get("email") || "";
  const storedEmail =
    typeof window !== "undefined"
      ? sessionStorage.getItem("pendingVerificationEmail") || ""
      : "";

  const [email, setEmail] = useState(queryEmail || storedEmail);
  const [sentEmail, setSentEmail] = useState(queryEmail || storedEmail);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (queryEmail) {
      sessionStorage.setItem("pendingVerificationEmail", queryEmail);
      setEmail(queryEmail);
      setSentEmail(queryEmail);
    }
  }, [queryEmail]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleResend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);

    const targetEmail = (email || sentEmail).trim();
    if (!targetEmail) {
      setError("Please enter your email address.");
      return;
    }

    try {
      const response = await resendVerification({ email: targetEmail });
      sessionStorage.setItem("pendingVerificationEmail", targetEmail);
      setSentEmail(targetEmail);
      toast.success(response.message || "Verification email sent.");
      setCooldown(response.retryAfter ?? 60);
    } catch (err: unknown) {
      const payload = err as ApiErrorPayload;
      if (payload?.code === "rate_limited") {
        setCooldown(payload.retryAfter ?? 60);
        toast.error("Please wait before requesting another email.");
        return;
      }
      setError(
        getAuthErrorMessage(err, "Could not resend the verification email.")
      );
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-xl">
            ✉️
          </div>
          <CardTitle className="text-center text-2xl font-bold">
            Check your email
          </CardTitle>
          <CardDescription className="text-center">
            {sentEmail
              ? `We sent a verification link to ${sentEmail}.`
              : "We sent a verification link to your email address."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!sentEmail && (
            <form onSubmit={handleResend} className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="email@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoComplete="email"
              />
            </form>
          )}

          <p className="text-sm text-muted-foreground">
            Click the link in the email to verify your account. The link expires
            in 5 minutes.
          </p>

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md border border-destructive/20">
              {error}
            </div>
          )}

          <Button
            className="w-full"
            type="button"
            onClick={() => handleResend()}
            disabled={loading || cooldown > 0}
          >
            {cooldown > 0
              ? `Resend in ${cooldown}s`
              : loading
                ? "Sending..."
                : "Resend verification email"}
          </Button>
        </CardContent>

        <CardFooter className="flex flex-col gap-2 text-center text-sm text-muted-foreground">
          <Link to="/register" className="text-primary hover:underline">
            Change email
          </Link>
          <Link to="/login" className="text-primary hover:underline">
            Back to login
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};

export default CheckEmail;
