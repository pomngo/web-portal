import { memo } from "react";

type TitleTextProps = {
  title: string;
  className?: string;
};

const TitleText = ({ title, className = "" }: TitleTextProps) => {
  return (
    <h2 className={`text-app-ink text-xl font-semibold sm:text-2xl ${className}`}>
      {title}
    </h2>
  );
};

export default memo(TitleText);
