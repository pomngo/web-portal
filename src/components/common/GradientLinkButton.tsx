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
      className={`from-btn02 to-btn01 bg-linear-to-tr to-75% bg-clip-text text-transparent decoration-btn01 shrink-0 rounded-sm px-1 py-1 text-sm font-medium text-nowrap underline-offset-4 hover:underline sm:text-base ${className}`}
    >
      {title || "View all"}
    </Link>
  );
};

export default GradientLinkButton;
