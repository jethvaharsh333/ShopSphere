import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";

import { useAuth } from "@/features/auth/auth.hooks";
import { getAuthErrorField, getAuthErrorMessage } from "@/features/auth/auth.utils";
import { isPasswordStrong } from "@/features/auth/passwordRules";
import { AuthBrandLink } from "@/features/auth/components/AuthBrandLink";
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

const Register = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { register, loading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!isPasswordStrong(password)) {
      setShowPasswordRequirements(true);
      setError("Please satisfy all password requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      const response = await register({ email, password, confirmPassword });
      const verificationEmail = response.email || email;

      sessionStorage.setItem("pendingVerificationEmail", verificationEmail);
      if (response.emailSent === false) {
        toast.error(
          response.message ||
            "Account created, but we couldn't send the verification email."
        );
      } else {
        toast.success("Confirmation email sent!");
      }
      navigate(
        `/check-email?email=${encodeURIComponent(verificationEmail)}`,
        { replace: true }
      );
    } catch (err: unknown) {
      const passwordError = getAuthErrorField(err, "password") || "";

      setFieldErrors({
        email: getAuthErrorField(err, "email") || "",
        password: passwordError,
        confirmPassword: getAuthErrorField(err, "confirmPassword") || "",
      });
      if (passwordError) {
        setShowPasswordRequirements(true);
      }
      setError(getAuthErrorMessage(err, "Registration failed"));
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <AuthBrandLink />
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold">
            {t("auth.register.title")}
          </CardTitle>
          <CardDescription>{t("auth.register.subtitle")}</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t("auth.register.email_label")}</Label>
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
              {fieldErrors.email && (
                <p className="text-sm text-destructive">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">
                {t("auth.register.password_label")}
              </Label>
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
              {fieldErrors.password && (
                <p className="text-sm text-destructive">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">
                {t("auth.register.confirm_password_label")}
              </Label>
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
              {fieldErrors.confirmPassword && (
                <p className="text-sm text-destructive">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md border border-destructive/20">
                {error}
              </div>
            )}

            <Button className="w-full" type="submit" disabled={loading}>
              {loading
                ? t("auth.register.loading_button")
                : t("auth.register.submit_button")}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex justify-center">
          <p className="text-sm text-muted-foreground">
            {t("auth.register.existing_account")}{" "}
            <Link
              to="/login"
              className="text-primary hover:underline font-medium"
            >
              {t("auth.register.sign_in_link")}
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};

export default Register;
