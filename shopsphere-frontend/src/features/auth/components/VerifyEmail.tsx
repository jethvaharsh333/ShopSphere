import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "@/features/auth/auth.hooks";
import { getAuthErrorMessage } from "@/features/auth/auth.utils";
import { AuthBrandLink } from "@/features/auth/components/AuthBrandLink";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

type VerificationState = "loading" | "success" | "error";

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { verifyEmail } = useAuth();
  const verifyEmailRef = useRef(verifyEmail);
  verifyEmailRef.current = verifyEmail;

  const token = searchParams.get("token") || "";
  const [state, setState] = useState<VerificationState>("loading");
  const [error, setError] = useState<string | null>(null);
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    if (!token) {
      setState("error");
      setError("This verification link is missing a token.");
      return;
    }

    const verify = async () => {
      try {
        await verifyEmailRef.current({ token });
        setState("success");
      } catch (err: unknown) {
        setState("error");
        setError(
          getAuthErrorMessage(
            err,
            "This verification link is invalid or has expired."
          )
        );
      }
    };

    verify();
  }, [token]);

  const handleResend = () => {
    const email = sessionStorage.getItem("pendingVerificationEmail") || "";
    if (email) {
      navigate(`/check-email?email=${encodeURIComponent(email)}`);
      return;
    }
    navigate("/check-email");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <AuthBrandLink />
      <Card className="w-full max-w-md">
        {state === "loading" && (
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
            <p className="text-sm text-muted-foreground">
              Verifying your email...
            </p>
          </CardContent>
        )}

        {state === "success" && (
          <>
            <CardHeader className="space-y-2 text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl">
                ✓
              </div>
              <CardTitle>Email verified</CardTitle>
              <CardDescription>
                Your email has been verified. You can now log in to ShopSphere.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full">
                <Link to="/login">Go to Login</Link>
              </Button>
            </CardContent>
          </>
        )}

        {state === "error" && (
          <>
            <CardHeader className="space-y-2 text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-2xl">
                !
              </div>
              <CardTitle>Verification failed</CardTitle>
              <CardDescription>
                {error ||
                  "This verification link is invalid or has expired. Request a new link to continue."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full" onClick={handleResend}>
                Resend link
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/login">Back to login</Link>
              </Button>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
};

export default VerifyEmail;
