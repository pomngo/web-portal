import { useRef, memo } from "react";

// List of categories matching the keys in keywordMap
const CATEGORIES = [
  { value: "", label: "All Interests", icon: "" },
  { value: "adventure", label: "Adventure", icon: "🚵" },
  { value: "social", label: "Social", icon: "🎉" },
  { value: "creative", label: "Creative", icon: "🎨" },
  { value: "tech", label: "Tech", icon: "💻" },
  { value: "wellness", label: "Wellness", icon: "🧘" },
  { value: "culinary", label: "Culinary", icon: "🍽️" },
  { value: "history", label: "History", icon: "🏛️" },
  { value: "music", label: "Music", icon: "🎵" },
  { value: "photography", label: "Photography", icon: "📷" },
  { value: "travel", label: "Travel", icon: "✈️" },
  { value: "fitness", label: "Fitness", icon: "💪" },
  { value: "gaming", label: "Gaming", icon: "🎮" },
  { value: "movies", label: "Movies & Shows", icon: "🎬" },
  { value: "nature", label: "Nature", icon: "🌳" }
];

interface InterestChipsProps {
  selectedFilter: string;
  setSelectedFilter: (value: React.SetStateAction<string>) => void;
}

const InterestChips = ({ selectedFilter, setSelectedFilter }: InterestChipsProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSelect = (label: string) => {
    // If the label is "All Interests", we set it to empty string
    const filterValue = label === "All Interests" ? "" : label;
    setSelectedFilter(filterValue);
  };

  return (
    <div className="mt-8 flex w-full flex-col px-1">
      <span className="text-sm font-medium text-slate-500 mb-3 ml-1">
        Filter by interest
      </span>
      {/* Horizontal Scrollable Container */}
      <div
        ref={containerRef}
        className="scrollbar-hide flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2"
      >
        {CATEGORIES.map((category) => {
          const isSelected =
            (!selectedFilter && category.label === "All Interests") ||
            selectedFilter.toLowerCase() === category.label.toLowerCase();

          return (
            <button
              key={category.label}
              onClick={() => handleSelect(category.label)}
              className={`flex snap-center items-center gap-2 rounded-full px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-medium border transition-all duration-300 outline-hidden cursor-pointer select-none whitespace-nowrap ${
                isSelected
                  ? "bg-btn01 text-white border-btn01 shadow-md shadow-orange-500/20"
                  : "bg-white text-slate-700 border-slate-200/80 hover:border-slate-400"
              }`}
            >
              {category.icon && <span className="text-sm" aria-hidden="true">{category.icon}</span>}
              <span>{category.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default memo(InterestChips);
