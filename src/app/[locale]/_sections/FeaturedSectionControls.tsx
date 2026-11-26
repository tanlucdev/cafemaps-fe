"use client";

import type { RefObject } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { motion, type MotionProps } from "framer-motion";
import { Check, ChevronDown, Coffee, Globe, History, MapPin, Search } from "lucide-react";
import GuidedFilterBar from "@/components/cafe/GuidedFilterBar";
import { DEFAULT_PROVINCE, FORMER_PROVINCES, PROVINCES } from "@/constants/provinces";
import type { CafeFilter as Filter } from "@/types/cafe";

const [quangNam, , , daNang] = FORMER_PROVINCES[0];

type ProvinceOption = {
  value: string;
  label: string;
  province: string;
  aliases?: string;
  formerProvince?: string;
};

const provinceOptions: ProvinceOption[] = PROVINCES.map(([province, label]) => ({
  value: province,
  label,
  province,
  aliases:
    province === DEFAULT_PROVINCE ? "tphcm tp hcm hcmc ho chi minh sai gon saigon" : undefined,
})).sort((a, b) => a.label.localeCompare(b.label, "vi"));

const firstProvinces = [DEFAULT_PROVINCE, "ha-noi"];
const priorityOptions = firstProvinces.flatMap((province) =>
  provinceOptions.filter((option) => option.province === province),
);
const otherOptions = provinceOptions.filter((option) => !firstProvinces.includes(option.province));

function normalizeProvinceName(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function matchProvince(option: ProvinceOption, query: string) {
  const name = normalizeProvinceName(`${option.label} ${option.aliases ?? ""}`);
  return normalizeProvinceName(query)
    .split(" ")
    .every((word) => name.includes(word));
}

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
  const province = filter.province ?? DEFAULT_PROVINCE;
  const ProvinceIcon = province === "all" ? Globe : filter.formerProvince ? History : MapPin;
  const nationwide: ProvinceOption = {
    value: "all",
    label: ts("allVietnam"),
    province: "all",
    aliases: "viet nam vietnam",
  };
  const formerQuangNam = {
    value: quangNam,
    label: ts("formerQuangNam"),
    province: daNang,
    formerProvince: quangNam,
  };
  const remainingOptions = filter.formerProvince
    ? [
        ...otherOptions.filter((option) => option.value === daNang),
        ...otherOptions.filter((option) => option.value !== daNang),
      ]
    : otherOptions;
  const groups = [
    { label: ts("provinceQuick"), items: [nationwide, ...priorityOptions], columns: 3 },
    { label: ts("provinceCurrent"), items: remainingOptions, columns: 2 },
    { label: ts("provinceFormer"), items: [formerQuangNam], columns: 1 },
  ];
  const selected =
    groups
      .flatMap((group) => group.items)
      .find((option) => option.value === (filter.formerProvince ?? province)) ?? nationwide;

  function changeProvince(option: ProvinceOption | null) {
    if (!option || (option.value === selected.value && !filter.nearMe)) return;
    onFilterChange({
      ...filter,
      province: option.province,
      formerProvince: option.formerProvince,
      districts: undefined,
      nearMe: undefined,
      lat: undefined,
      lng: undefined,
      radiusKm: undefined,
    });
  }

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
          <Combobox.Root<ProvinceOption>
            items={groups}
            grid
            value={selected}
            onValueChange={changeProvince}
            isItemEqualToValue={(a, b) => a.value === b.value}
            filter={matchProvince}
            autoHighlight
          >
            <Combobox.Trigger
              aria-label={`${ts("provinceLabel")}: ${selected.label}`}
              className="flex min-h-13 w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-left text-[var(--foreground)] shadow-[var(--shadow-sm)] transition-colors outline-none hover:border-[var(--accent)] focus-visible:border-[#8f5a16] focus-visible:shadow-none aria-expanded:border-[#8f5a16]"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--accent-light)] text-[#925817] dark:bg-[#493726] dark:text-[#e7ad62]">
                <ProvinceIcon aria-hidden size={16} />
              </span>
              <span className="min-w-0 flex-1 py-1">
                <span className="mb-0.5 block text-[11px] font-medium text-[var(--foreground-muted)]">
                  {selected.formerProvince ? ts("nowDaNang") : ts("provinceLabel")}
                </span>
                <span className="block text-sm leading-tight font-bold">{selected.label}</span>
              </span>
              <Combobox.Icon
                render={
                  <ChevronDown
                    aria-hidden
                    className="size-4 shrink-0 text-[var(--foreground-muted)]"
                  />
                }
              />
            </Combobox.Trigger>
            <Combobox.Portal>
              <Combobox.Positioner
                align="end"
                sideOffset={8}
                collisionPadding={16}
                className="z-[60]"
              >
                <Combobox.Popup
                  aria-label={ts("provinceLabel")}
                  className="flex max-h-[min(21rem,var(--available-height))] w-[min(21rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] shadow-[0_14px_38px_rgba(44,26,14,0.16)]"
                >
                  <Combobox.InputGroup className="relative shrink-0 border-b border-[var(--border)] p-2.5">
                    <Search
                      aria-hidden
                      className="pointer-events-none absolute top-6 left-5 size-4 text-[var(--foreground-muted)]"
                    />
                    <Combobox.Input
                      aria-label={ts("provinceSearch")}
                      placeholder={ts("provinceSearch")}
                      className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface-raised)] pr-3 pl-8 text-base outline-none placeholder:text-[var(--foreground-muted)] focus:border-[#8f5a16]! focus:shadow-none! focus:ring-0! lg:text-sm dark:bg-[var(--background)]"
                    />
                  </Combobox.InputGroup>
                  <Combobox.Empty className="px-4 pb-4 text-sm text-[var(--foreground-muted)] empty:hidden">
                    {ts("provinceNoResults")}
                  </Combobox.Empty>
                  <Combobox.List className="min-h-0 overflow-y-auto overscroll-contain px-2.5 pb-2.5 empty:hidden">
                    {(group: (typeof groups)[number]) => (
                      <Combobox.Group key={group.label} items={group.items} className="pt-2.5">
                        <Combobox.GroupLabel className="mb-1.5 px-1 text-xs font-semibold text-[var(--foreground-muted)]">
                          {group.label}
                        </Combobox.GroupLabel>
                        {Array.from(
                          { length: Math.ceil(group.items.length / group.columns) },
                          (_, row) => (
                            <Combobox.Row
                              key={row}
                              className="grid gap-1"
                              style={{
                                gridTemplateColumns: `repeat(${group.columns}, minmax(0, 1fr))`,
                              }}
                            >
                              {group.items
                                .slice(row * group.columns, (row + 1) * group.columns)
                                .map((option) => (
                                  <Combobox.Item
                                    key={option.value}
                                    value={option}
                                    className={`flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 px-2 text-sm font-medium text-[var(--foreground)] outline-none data-highlighted:bg-[#f2e2c8] data-selected:bg-[var(--accent-light)] data-selected:font-bold dark:data-highlighted:bg-[#493726] dark:data-selected:bg-[#373028] ${group.columns === 3 ? "justify-center rounded-full border border-[var(--border)] bg-[var(--surface-raised)] px-1.5 text-center text-[13px] dark:bg-[var(--background)]" : "rounded-xl text-left"}`}
                                  >
                                    <span>
                                      <span className="block leading-tight">{option.label}</span>
                                      {option.formerProvince && (
                                        <span className="block text-xs font-medium text-[var(--foreground-muted)]">
                                          {ts("nowDaNang")}
                                        </span>
                                      )}
                                      {selected.formerProvince && option.value === daNang && (
                                        <span className="block text-xs font-medium text-[var(--foreground-muted)]">
                                          {ts("allDaNang")}
                                        </span>
                                      )}
                                    </span>
                                    {group.columns !== 3 && (
                                      <Combobox.ItemIndicator
                                        render={
                                          <Check
                                            aria-hidden
                                            className="ml-auto size-3.5 shrink-0 text-[#925817] dark:text-[#e7ad62]"
                                          />
                                        }
                                      />
                                    )}
                                  </Combobox.Item>
                                ))}
                            </Combobox.Row>
                          ),
                        )}
                      </Combobox.Group>
                    )}
                  </Combobox.List>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
        </motion.div>

        <div className="-mx-2 mt-6 md:sticky md:top-[82px] md:z-50 md:mx-0 md:mt-7 md:rounded-[24px] md:border md:border-[var(--border)] md:bg-[var(--surface-raised)]/92 md:px-4 md:shadow-[var(--shadow-warm)] md:backdrop-blur-xl">
          <GuidedFilterBar filter={filter} onChange={onFilterChange} districts={activeDistricts} />
        </div>
      </div>
    </section>
  );
}
