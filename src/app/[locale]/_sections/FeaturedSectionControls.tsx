"use client";

import type { RefObject } from "react";
import { motion, type MotionProps } from "framer-motion";
import { Coffee, Search } from "lucide-react";
import GuidedFilterBar from "@/components/cafe/GuidedFilterBar";
import ProvincePicker from "./ProvincePicker";
import type { CafeFilter as Filter } from "@/types/cafe";

interface FeaturedSectionControlsProps {
  activeDistricts?: string[];
  filter: Filter;
  headerMotion: MotionProps;
  searchInput: string;
  searchInputRef: RefObject<HTMLInputElement | null>;
  setSearchInput: (value: string) => void;
  ts: (key: string) => string;
  onFilterChange: (filter: Filter) => void;
  onSearchSubmit: () => void;
}

export default function FeaturedSectionControls({
  activeDistricts,
  filter,
  headerMotion,
  searchInput,
  searchInputRef,
  setSearchInput,
  ts,
  onFilterChange,
  onSearchSubmit,
}: FeaturedSectionControlsProps) {
  return (
    <section className="relative z-30 border-b border-[var(--border)] bg-[var(--surface)]/92 pt-[104px] pb-4 shadow-[var(--shadow-sm)] backdrop-blur-xl sm:pt-[108px] sm:pb-5">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div {...headerMotion} className="max-w-3xl pb-4 md:pb-5">
          <p className="mb-2 hidden items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--accent-light)] px-3 py-1.5 text-xs font-bold text-[var(--accent)] shadow-[var(--shadow-sm)] backdrop-blur-md md:inline-flex">
            <Coffee size={13} aria-hidden /> {ts("eyebrow")}
          </p>
          <h1 className="font-lora text-[24px] leading-tight font-bold whitespace-nowrap text-[var(--foreground)] md:text-[44px]">
            {ts("heading")}
          </h1>
          <p className="mt-2 hidden max-w-2xl text-base leading-6 font-medium text-[var(--foreground-muted)] md:block">
            {ts("subtitle")}
          </p>
        </motion.div>

        <motion.div
          {...headerMotion}
          className="grid max-w-4xl items-center gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,15rem)] sm:gap-3"
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSearchSubmit();
            }}
            className="flex h-13 min-w-0 items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-raised)] p-1 pl-4 shadow-[var(--shadow-sm)] transition-colors focus-within:border-[#8f5a16] focus-within:shadow-none"
          >
            <Search size={16} aria-hidden className="shrink-0 text-[var(--foreground-muted)]" />
            <input
              ref={searchInputRef}
              type="text"
              aria-label={ts("placeholder")}
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={ts("placeholder")}
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-base text-[var(--foreground)] outline-none placeholder:text-[var(--foreground-muted)] focus:!border-0 focus:!shadow-none focus:!ring-0 lg:text-sm"
            />
            <button
              type="submit"
              className="h-full shrink-0 cursor-pointer rounded-full bg-[#925817] px-4 text-sm font-bold text-white transition-colors hover:bg-[#754410] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8f5a16] sm:px-4 dark:bg-[#e7ad62] dark:text-[#2c1a0e] dark:hover:bg-[#f0bd7e]"
            >
              {ts("button")}
            </button>
          </form>
          <ProvincePicker filter={filter} onChange={onFilterChange} ts={ts} />
        </motion.div>

        <div className="-mx-2 mt-6 md:sticky md:top-[82px] md:z-50 md:mx-0 md:mt-7 md:rounded-[24px] md:border md:border-[var(--border)] md:bg-[var(--surface-raised)]/92 md:px-4 md:shadow-[var(--shadow-warm)] md:backdrop-blur-xl">
          <GuidedFilterBar filter={filter} onChange={onFilterChange} districts={activeDistricts} />
        </div>
      </div>
    </section>
  );
}
