import { memo } from "react";

type TitleTextProps = {
  title: string;
  className?: string;
};

const TitleText = ({ title, className = "" }: TitleTextProps) => {
  return (
    <h2 className={`text-primary-dark text-xl font-semibold tracking-tight sm:text-2xl lg:text-[1.75rem] ${className}`}>
      {title}
    </h2>
  );
};

export default memo(TitleText);
