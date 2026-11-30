import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "@/features/auth/auth.hooks";
import { getAuthErrorMessage } from "@/features/auth/auth.utils";
import { isPasswordStrong } from "@/features/auth/passwordRules";
import { PasswordChecklist } from "@/features/auth/components/PasswordChecklist";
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

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { resetPassword, loading } = useAuth();

  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showPasswordRequirements, setShowPasswordRequirements] =
    useState(false);

  const handlePasswordChange = (value: string) => {
    setPassword(value);

    if (showPasswordRequirements && isPasswordStrong(value)) {
      setShowPasswordRequirements(false);
      setError((current) =>
        current === "Please satisfy all password requirements." ? null : current
      );
    }
  };

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => {
      navigate("/login", { replace: true });
    }, 1800);
    return () => clearTimeout(timer);
  }, [success, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("This reset link is missing a token.");
      return;
    }

    if (!isPasswordStrong(password)) {
      setShowPasswordRequirements(true);
      setError("Please satisfy all password requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      await resetPassword({ token, password, confirmPassword });
      setSuccess(true);
    } catch (err: unknown) {
      setError(
        getAuthErrorMessage(
          err,
          "This reset link is invalid or has expired. Please request a new link."
        )
      );
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl">
              ✓
            </div>
            <CardTitle>Password reset successful</CardTitle>
            <CardDescription>
              You can now log in with your new password. Redirecting to login...
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link to="/login">Go to Login</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold">Reset password</CardTitle>
          <CardDescription>
            Choose a new password for your ShopSphere account.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => handlePasswordChange(e.target.value)}
                disabled={loading}
                autoComplete="new-password"
              />
              {showPasswordRequirements && (
                <PasswordChecklist password={password} className="pt-1" />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm new password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                autoComplete="new-password"
              />
            </div>

            {error && (
              <div className="space-y-2 text-sm text-destructive bg-destructive/10 p-3 rounded-md border border-destructive/20">
                <p>{error}</p>
                <Link
                  to="/forgot-password"
                  className="font-medium underline underline-offset-4"
                >
                  Request new link
                </Link>
              </div>
            )}

            <Button className="w-full" type="submit" disabled={loading || !token}>
              {loading ? "Resetting..." : "Reset password"}
            </Button>

            {!token && (
              <p className="text-sm text-muted-foreground">
                This page needs a valid reset token.{" "}
                <Link
                  to="/forgot-password"
                  className="text-primary hover:underline"
                >
                  Request a new link
                </Link>
                .
              </p>
            )}
          </form>
        </CardContent>

        <CardFooter className="justify-center">
          <Link to="/login" className="text-sm text-primary hover:underline">
            Back to login
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ResetPassword;
