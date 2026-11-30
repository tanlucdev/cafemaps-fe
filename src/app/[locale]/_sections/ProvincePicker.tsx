"use client";

import { useState } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, Globe, History, MapPin, Search } from "lucide-react";
import { getCafeProvinceCatalog } from "@/apis/cafes";
import { DEFAULT_PROVINCE, FORMER_PROVINCES, PROVINCES } from "@/constants/provinces";
import type { CafeFilter as Filter } from "@/types/cafe";

const [quangNam, , , daNang] = FORMER_PROVINCES[0];

type ProvinceOption = {
  value: string;
  label: string;
  province: string;
  aliases?: string;
  quickLabel?: string;
  formerProvince?: string;
};

const daLatProvince = "lam-dong";
const provinceOptions: ProvinceOption[] = PROVINCES.map(([province, label]) => ({
  value: province,
  label,
  province,
  aliases:
    province === DEFAULT_PROVINCE ? "tphcm tp hcm hcmc ho chi minh sai gon saigon" : undefined,
  quickLabel: province === daLatProvince ? "Đà Lạt" : undefined,
})).sort((a, b) => a.label.localeCompare(b.label, "vi"));

const firstProvinces = [DEFAULT_PROVINCE, "ha-noi", daLatProvince, daNang, "hue"];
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
  const name = normalizeProvinceName(
    `${option.label} ${option.quickLabel ?? ""} ${option.aliases ?? ""}`,
  );
  return normalizeProvinceName(query)
    .split(" ")
    .every((word) => name.includes(word));
}

export default function ProvincePicker({
  filter,
  onChange,
  ts,
}: {
  filter: Filter;
  onChange: (filter: Filter) => void;
  ts: (key: string) => string;
}) {
  const nationwide: ProvinceOption = {
    value: "all",
    label: ts("allVietnam"),
    province: "all",
    aliases: "viet nam vietnam",
  };
  const formerQuangNam: ProvinceOption = {
    value: quangNam,
    label: ts("formerQuangNam"),
    province: daNang,
    formerProvince: quangNam,
  };
  const { data: provinceCatalog } = useQuery({
    queryKey: ["cafe-province-catalog"],
    queryFn: ({ signal }) => getCafeProvinceCatalog(signal),
    staleTime: 5 * 60_000,
    retry: false,
  });
  const formerEnabled = provinceCatalog?.some(
    (province) =>
      province.slug === daNang &&
      province.formerProvinces.some((former) => former.slug === quangNam),
  );
  const groups = [
    { label: ts("provinceQuick"), items: [nationwide, ...priorityOptions], columns: 3 },
    { label: ts("provinceCurrent"), items: otherOptions, columns: 2 },
    ...(formerEnabled
      ? [{ label: ts("provinceFormer"), items: [formerQuangNam], columns: 1 }]
      : []),
  ];
  const options = [nationwide, ...provinceOptions, formerQuangNam];
  const scopes = filter.provinceScopes ?? [{ province: DEFAULT_PROVINCE }];
  const selected = scopes.length
    ? scopes.flatMap(({ province, formerProvince }) => {
        const option = options.find((item) => item.value === (formerProvince ?? province));
        return option ? [option] : [];
      })
    : [nationwide];
  const ProvinceIcon =
    scopes.length === 0
      ? Globe
      : selected.length === 1 && selected[0].formerProvince
        ? History
        : MapPin;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ProvinceOption[]>([]);
  const selectedLabel = selected.map(({ label }) => label).join(" · ");

  function changeSelection(next: ProvinceOption[]) {
    const added = next.find((option) => !draft.some((item) => item.value === option.value));
    if (!added) return setDraft(next);
    if (added.value === "all") return setDraft([added]);

    const other = next.filter(
      (option) => option.value !== "all" && option.province !== added.province,
    );
    setDraft([...other, added]);
  }

  function applySelection() {
    if (!draft.length) return;
    setOpen(false);
    if (
      !filter.nearMe &&
      draft.length === selected.length &&
      draft.every((option, index) => option.value === selected[index].value)
    )
      return;

    onChange({
      ...filter,
      provinceScopes:
        draft[0].value === "all"
          ? []
          : draft.map(({ province, formerProvince }) => ({ province, formerProvince })),
      districts: undefined,
      nearMe: undefined,
      lat: undefined,
      lng: undefined,
      radiusKm: undefined,
    });
  }

  return (
    <Combobox.Root<ProvinceOption, true>
      items={groups}
      grid
      multiple
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setDraft(selected);
        setOpen(nextOpen);
      }}
      value={open ? draft : selected}
      onValueChange={changeSelection}
      isItemEqualToValue={(a, b) => a.value === b.value}
      filter={matchProvince}
      autoHighlight
    >
      <Combobox.Trigger
        aria-label={`${ts("provinceLabel")}: ${selectedLabel}`}
        className="flex min-h-13 w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-left text-[var(--foreground)] shadow-[var(--shadow-sm)] transition-colors outline-none hover:border-[var(--accent)] focus-visible:border-[#8f5a16] focus-visible:shadow-none aria-expanded:border-[#8f5a16]"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--accent-light)] text-[#925817] dark:bg-[#493726] dark:text-[#e7ad62]">
          <ProvinceIcon aria-hidden size={16} />
        </span>
        <span className="min-w-0 flex-1 py-1">
          <span className="mb-0.5 block text-[11px] font-medium text-[var(--foreground-muted)]">
            {selected.length === 1 && selected[0].formerProvince
              ? ts("nowDaNang")
              : ts("provinceLabel")}
          </span>
          <span className="block truncate text-sm leading-tight font-bold">{selectedLabel}</span>
        </span>
        <Combobox.Icon
          render={
            <ChevronDown aria-hidden className="size-4 shrink-0 text-[var(--foreground-muted)]" />
          }
        />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner align="end" sideOffset={8} collisionPadding={16} className="z-[60]">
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
                className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface-raised)] pr-3 pl-8 text-base outline-none placeholder:text-[var(--foreground-muted)] focus:rounded-full! focus:border-[#8f5a16]! focus:shadow-none! focus:ring-0! focus-visible:outline-none lg:text-sm dark:bg-[var(--background)]"
              />
            </Combobox.InputGroup>
            <Combobox.Empty className="px-4 py-3 text-sm text-[var(--foreground-muted)] empty:hidden">
              {ts("provinceNoResults")}
            </Combobox.Empty>
            <Combobox.List className="min-h-0 overflow-y-auto overscroll-contain px-2.5 pb-2.5 empty:hidden">
              {(group: (typeof groups)[number]) => (
                <Combobox.Group
                  key={group.label}
                  items={group.items}
                  className="grid gap-1.5 pt-2.5"
                >
                  <Combobox.GroupLabel className="px-1 text-xs font-semibold text-[var(--foreground-muted)]">
                    {group.label}
                  </Combobox.GroupLabel>
                  {Array.from(
                    { length: Math.ceil(group.items.length / group.columns) },
                    (_, row) => (
                      <Combobox.Row
                        key={row}
                        className="grid gap-1.5"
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
                              aria-label={
                                option.quickLabel
                                  ? `${option.quickLabel}, ${ts("provinceAllLamDong")}`
                                  : undefined
                              }
                              className={`relative flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 px-2 text-sm font-medium text-[var(--foreground)] transition-colors outline-none data-highlighted:bg-[#f2e2c8] data-selected:bg-[var(--accent-light)] data-selected:font-bold dark:data-highlighted:bg-[#493726] dark:data-selected:bg-[#373028] ${group.columns === 3 ? "h-12 justify-center rounded-xl border border-[#d9be9d] bg-[var(--surface-raised)] px-1.5 text-center text-[13px] data-highlighted:border-[#b47a3a] data-selected:border-[#a56828] data-selected:bg-[#f4dfbe] dark:border-[#695747] dark:data-selected:border-[var(--accent)] dark:data-selected:bg-[#493726]" : "rounded-xl text-left"}`}
                            >
                              <span>
                                <span className="block leading-tight">
                                  {option.quickLabel ?? option.label}
                                </span>
                                {option.formerProvince && (
                                  <span className="block text-xs font-medium text-[var(--foreground-muted)]">
                                    {ts("nowDaNang")}
                                  </span>
                                )}
                                {draft.some((item) => item.formerProvince === quangNam) &&
                                  option.value === daNang && (
                                    <span className="block text-xs font-medium text-[var(--foreground-muted)]">
                                      {ts("allDaNang")}
                                    </span>
                                  )}
                              </span>
                              <Combobox.ItemIndicator
                                render={
                                  <Check
                                    aria-hidden
                                    className={`size-3.5 shrink-0 text-[#925817] dark:text-[#e7ad62] ${group.columns === 3 ? "absolute top-1 right-1 size-3" : "ml-auto"}`}
                                  />
                                }
                              />
                            </Combobox.Item>
                          ))}
                      </Combobox.Row>
                    ),
                  )}
                </Combobox.Group>
              )}
            </Combobox.List>
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border)] p-2.5">
              <p aria-live="polite" className="px-1 text-xs font-medium text-[var(--foreground)]">
                {draft[0]?.value === "all"
                  ? ts("allVietnam")
                  : `${draft.length} · ${ts("provinceSelectionHint")}`}
              </p>
              <button
                type="button"
                onClick={applySelection}
                disabled={!draft.length}
                className="min-h-11 shrink-0 cursor-pointer rounded-full bg-[#925817] px-4 text-sm font-bold text-white hover:bg-[#754410] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#e7ad62] dark:text-[#2c1a0e] dark:hover:bg-[#f0bd7e]"
              >
                {ts("provinceApply")}
              </button>
            </div>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
