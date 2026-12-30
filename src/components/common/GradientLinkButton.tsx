import { Link } from "react-router-dom";

type GradientLinkButtonProps = {
  to: string;
  title?: string;
  className?: string;
};

// Text link used at the end of section headers to open the full listing.
const GradientLinkButton = ({ to, title = "", className = "" }: GradientLinkButtonProps) => {
  return (
    <Link
      to={to}
      className={`text-app-link shrink-0 rounded-sm px-1 py-1 text-sm font-semibold text-nowrap underline-offset-4 hover:underline sm:text-[15px] ${className}`}
    >
      {title || "View all"}
    </Link>
  );
};

export default GradientLinkButton;
