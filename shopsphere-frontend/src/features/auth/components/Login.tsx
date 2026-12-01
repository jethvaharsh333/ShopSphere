import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";

import { useAuth } from "@/features/auth/auth.hooks";
import { getAuthErrorMessage } from "@/features/auth/auth.utils";
import type { ApiErrorPayload } from "@/features/auth/auth.types";
import { AuthBrandLink } from "@/features/auth/components/AuthBrandLink";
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

const Login = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login, resendVerification, loading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const location = useLocation();
  const from =
    typeof location.state?.from === "string"
      ? location.state.from
      : location.state?.from?.pathname;

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isResending) return;

    setError(null);
    setUnverifiedEmail(null);

    try {
      const loggedInUser = await login({ email, password });
      const destination =
        from ||
        (loggedInUser.user.userType === "admin" ? "/admin" : "/products");

      navigate(destination, { replace: true });
    } catch (err: unknown) {
      const payload = err as ApiErrorPayload;

      if (payload?.code === "email_not_verified") {
        setUnverifiedEmail(payload.email || email);
        return;
      }

      setPassword("");
      setError("Incorrect email or password");
      requestAnimationFrame(() => passwordInputRef.current?.focus());
    }
  };

  const handleResend = async () => {
    if (isResending || cooldown > 0) return;

    const targetEmail = unverifiedEmail || email;
    if (!targetEmail) {
      setError("Please enter your email address first.");
      return;
    }

    setIsResending(true);
    try {
      const response = await resendVerification({ email: targetEmail });
      toast.success(response.message || "Verification email sent.");
      setCooldown(response.retryAfter ?? 60);
    } catch (err: unknown) {
      const payload = err as ApiErrorPayload;
      if (payload?.code === "rate_limited") {
        setCooldown(payload.retryAfter ?? 60);
        toast.error("Please wait before requesting another email.");
      } else {
        setError(
          getAuthErrorMessage(err, "Could not resend verification email.")
        );
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <AuthBrandLink />
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold">
            {t("auth.login.title")}
          </CardTitle>
          <CardDescription>{t("auth.login.subtitle")}</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t("auth.login.email_label")}</Label>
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
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">
                  {t("auth.login.password_label")}
                </Label>
                <Link
                  to="/forgot-password"
                  className="text-sm text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                ref={passwordInputRef}
                type="password"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoComplete="current-password"
              />
            </div>

            {unverifiedEmail && (
              <div className="space-y-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <p className="font-medium">Please verify your email</p>
                <p>
                  We sent a verification link to{" "}
                  <span className="font-medium">{unverifiedEmail}</span>.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResend}
                  disabled={loading || isResending || cooldown > 0}
                >
                  {isResending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : cooldown > 0 ? (
                    `Resend in ${cooldown}s`
                  ) : (
                    "Resend verification email"
                  )}
                </Button>
              </div>
            )}

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md border border-destructive/20">
                {error}
              </div>
            )}

            <Button
              className="w-full"
              type="submit"
              disabled={loading || isResending}
            >
              {loading && !isResending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("auth.login.loading_button")}
                </>
              ) : (
                t("auth.login.submit_button")
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex justify-center">
          <p className="text-sm text-muted-foreground">
            {t("auth.login.no_account")}{" "}
            <Link
              to="/register"
              className="text-primary hover:underline font-medium"
            >
              {t("auth.login.sign_up_link")}
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};

export default Login;
