import { Check, Circle } from "lucide-react";

import { PASSWORD_RULES } from "../passwordRules";

interface PasswordChecklistProps {
  password: string;
  className?: string;
}

export const PasswordChecklist = ({
  password,
  className = "",
}: PasswordChecklistProps) => {
  return (
    <ul className={`space-y-1.5 text-sm ${className}`.trim()}>
      {PASSWORD_RULES.map((rule) => {
        const passed = rule.test(password);

        return (
          <li
            key={rule.id}
            className={`flex items-center gap-2 ${
              passed ? "text-emerald-600" : "text-muted-foreground"
            }`}
          >
            {passed ? (
              <Check className="h-4 w-4 shrink-0" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{rule.label}</span>
          </li>
        );
      })}
    </ul>
  );
};
