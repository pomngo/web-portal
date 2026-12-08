import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { images } from "../../../constants/images";
import { navItems } from "../../../constants/data";
import { handleExternalRedirect } from "../../../constants/urls";
import SearchBar from "./common/SearchBar";

const TopNav = () => {
  const location = useLocation();

  const navRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const [sliderStyle, setSliderStyle] = useState({
    width: 0,
    left: 0,
  });

  useEffect(() => {
    const activeIndex = navItems.findIndex((item) => {
      if ((item as any).isExternal) {
        return false;
      }
      if (item.path === "/") {
        return location.pathname === "/";
      }

      return location.pathname.startsWith(item.path);
    });

    const activeItem = activeIndex >= 0 ? navRefs.current[activeIndex] : null;
    if (!activeItem) return;

    const updateSlider = () => {
      setSliderStyle({
        width: activeItem.offsetWidth,
        left: activeItem.offsetLeft,
      });
    };

    updateSlider();

    // Nav item sizes change after the first paint on a direct page load
    // (web font finishes loading, active item turns bold, window resizes),
    // so re-measure whenever any nav item's size changes.
    const observer = new ResizeObserver(updateSlider);
    navRefs.current.forEach((el) => el && observer.observe(el));
    document.fonts?.ready.then(updateSlider);

    return () => observer.disconnect();
  }, [location.pathname]);

  return (
    <div className="from-nav01 via-nav02 bg-linear-to-b to-[10%_15%] px-3 py-3 sm:px-6 md:px-8 lg:px-12 xl:px-16">
      {/* top */}
      <div className="flex items-center justify-between">
        {/* Logo */}
        <Link to={"/"} className="flex-shrink-0">
          <img src={images.logo} alt="FlocknGo Events - Discover Local Activities & Events" className="h-12 sm:h-16 transition-all" />
        </Link>

        {/* Navigation */}
        <div className="relative">
          {/* Dynamic Sliding Background */}
          <div
            className="bg-btn-light/20 absolute top-2 h-10 rounded-full transition-all duration-300 ease-in-out"
            style={{
              width: sliderStyle.width,
              transform: `translateX(${sliderStyle.left}px)`,
            }}
          />

          {/* Nav Items */}
          <div className="relative hidden items-center gap-2 sm:flex">
            {navItems.map((item, index) => {
              const Icon = item.icon;
              const isExternal = (item as any).isExternal;

              if (isExternal) {
                return (
                  <a
                    key={item.path}
                    href={item.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    ref={(el) => {
                      navRefs.current[index] = el;
                    }}
                    className="group relative z-10 flex h-14 items-center justify-center rounded-full px-6 text-sm font-medium transition-all duration-300 text-secondary/70 hover:text-black cursor-pointer"
                  >
                    {Icon && (
                      <Icon className="mr-2 h-5 w-5 transition-all duration-300 text-secondary/70 group-hover:text-btn01" />
                    )}

                    <span className="text-[12px] transition-all duration-300 sm:text-[13px] md:text-[14px] lg:text-[15px] xl:text-[16px] text-secondary/70 text-[15px] font-medium group-hover:text-black">
                      {item.name}
                    </span>
                  </a>
                );
              }

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  ref={(el) => {
                    navRefs.current[index] = el as HTMLAnchorElement | null;
                  }}
                  className={({ isActive }) =>
                    `group relative z-10 flex h-14 items-center justify-center rounded-full px-6 text-sm font-medium transition-all duration-300 ${
                      isActive ? "" : "text-secondary/70 hover:text-black"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {Icon && (
                        <Icon
                          className={`mr-2 h-5 w-5 transition-all duration-300 ${
                            isActive ? "text-btn01" : "text-secondary/70 group-hover:text-black"
                          }`}
                        />
                      )}

                      <span
                        className={`text-[12px] transition-all duration-300 sm:text-[13px] md:text-[14px] lg:text-[15px] xl:text-[16px] ${
                          isActive
                            ? "from-btn01 to-btn02 bg-linear-to-tr bg-clip-text text-transparent font-semibold"
                            : "text-secondary/70 text-[15px] font-medium group-hover:text-black"
                        }`}
                      >
                        {item.name}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>

        {/* Button */}
        <div className="relative flex-shrink-0">
          <button
            onClick={() => handleExternalRedirect()}
            className="from-btn02 to-btn01 bg-linear-to-tr to-75% text-white cursor-pointer rounded-full px-3.5 py-1.5 text-xs sm:px-5 sm:py-2 text-nowrap transition-all duration-300 sm:text-[13px] md:text-[14px] lg:text-[15px] xl:text-[17px] font-semibold"
          >
            Start a Community
          </button>
        </div>
      </div>

      {/* bottom */}
      <SearchBar />
    </div>
  );
};

export default TopNav;
