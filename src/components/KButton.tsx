import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  variant: "gold" | "crimson" | "cream";
  size?: "lg" | "sm";
  icon?: ReactNode;
  children: ReactNode;
};

/** The one button style used everywhere (see .kb in globals.css). */
export function KButton({ variant, size = "lg", icon, children, type = "button", ...rest }: Props) {
  return (
    <span className="kb-wrap" data-disabled={rest.disabled ? "true" : "false"}>
      <button type={type} className={`kb kb-${variant}${size === "sm" ? " kb-sm" : ""}`} {...rest}>
        {icon && <span className="kb-icon" aria-hidden="true">{icon}</span>}
        <span className="kb-text">{children}</span>
      </button>
    </span>
  );
}
