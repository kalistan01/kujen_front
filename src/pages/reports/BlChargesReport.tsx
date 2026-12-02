import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { nextPaint } from "@/pages/assignment/lib/printPage";
import { brandFile } from "@/lib/brand";
import { handlePrint } from "./lib";
import { formatDate } from "@/pages/assignment/lib/dates";
import {
  formatMoney,
  formatMoneyCompact,
  toAmount,
} from "@/pages/assignment/lib/financials";
import {
  SINGLE_FIELDS,
  blChargesTotal,
  effectiveBlCharges,
  sumRows,
} from "@/pages/assignment/lib/blCharges";
import { KpiCard, ReportTable } from "./shared";
import ShippingLineSelect from "@/pages/assignment/components/ShippingLineSelect";
import { shippingLineIdOf, type ShippingLine } from "@/hooks/useShippingLines";

const rentList = (rows: any): any[] => (Array.isArray(rows) ? rows : []);

const rentDetail = (rows: any) =>
  rentList(rows)
    .map((row) =>
      row?.date
        ? `${formatDate(row.date)}: ${toAmount(row?.amount)}`
        : String(toAmount(row?.amount))
    )
    .join("; ");

function RentCell({ rows, total }: { rows: any; total: number }) {
  const list = rentList(rows);
  if (!list.length) return <>—</>;
  return (
    <div className="space-y-0.5">
      {list.map((row, index) => (
        <p key={row?._id || index} className="whitespace-nowrap text-xs">
          {row?.date ? (
            <span className="text-muted-foreground">{formatDate(row.date)}: </span>
          ) : null}
          {formatMoney(toAmount(row?.amount))}
        </p>
      ))}
      {list.length > 1 ? (
        <p className="whitespace-nowrap text-xs font-semibold">
          {formatMoney(total)}
        </p>
      ) : null}
    </div>
  );
}
import type { ContainerRow } from "./lib";

export type BlChargeRow = {
  assignment: any;
  charges: any;
  shippingLineId: string;
  shippingLineName: string;
  containers: number;
  portRent: number;
  shippingRent: number;
  others: number;
  total: number;
};

const SINGLE_BEFORE_RENT = SINGLE_FIELDS.slice(0, 5);
const SINGLE_AFTER_RENT = SINGLE_FIELDS.slice(5);

export function blChargeRows(
  rows: ContainerRow[],
  shippingLineNames: Map<string, string> = new Map()
): BlChargeRow[] {
  const map = new Map<string, BlChargeRow>();
  rows.forEach((row) => {
    const key = String(row.assignment?._id || row.assignment?.blNo || "");
    if (!key) return;
    const existing = map.get(key);
    if (existing) {
      existing.containers += 1;
      return;
    }
    const charges = effectiveBlCharges(row.assignment);
    const shippingLineId = shippingLineIdOf(charges.shippingLine);
    map.set(key, {
      assignment: row.assignment,
      charges,
      shippingLineId,
      shippingLineName: shippingLineNames.get(shippingLineId) || "",
      containers: 1,
      portRent: sumRows(charges.portRent),
      shippingRent: sumRows(charges.shippingRent),
      others: sumRows(charges.others),
      total: blChargesTotal(charges),
    });
  });
  const createdTime = (item: BlChargeRow) => {
    const time = new Date(item.assignment?.createdAt || 0).getTime();
    return Number.isNaN(time) ? 0 : time;
  };
  // Newest assignments first.
  return Array.from(map.values()).sort((a, b) => createdTime(b) - createdTime(a));
}

export function blChargesCsv(items: BlChargeRow[]) {
  const headers = [
    "BL",
    "Shipping Line",
    "IMP No",
    "Cusdec Date",
    "Cusdec No",
    "Reg No",
    "Item",
    "Exporter",
    "Importer",
    "Containers",
    ...SINGLE_BEFORE_RENT.map((field) => field.label),
    "Port Rent",
    "Port Rent Detail",
    "Shipping Rent",
    "Shipping Rent Detail",
    ...SINGLE_AFTER_RENT.map((field) => field.label),
    "Duty Receipt No",
    "Others",
    "Others Detail",
    "Total",
  ];
  const data = items.map((item) => {
    const a = item.assignment || {};
    const charges = item.charges || {};
    const othersDetail = (Array.isArray(charges.others) ? charges.others : [])
      .map((row: any) => `${row?.name || "Other"}: ${toAmount(row?.amount)}`)
      .join("; ");
    return [
      a.blNo || "",
      item.shippingLineName,
      charges.impNo || "",
      a.cusdecDate ? formatDate(a.cusdecDate) : "",
      a.cusdecNo || "",
      a.regNo || "",
      a.item || "",
      a.exporter || "",
      a.importer || "",
      item.containers,
      ...SINGLE_BEFORE_RENT.map((field) => toAmount(charges[field.key])),
      item.portRent,
      rentDetail(charges.portRent),
      item.shippingRent,
      rentDetail(charges.shippingRent),
      ...SINGLE_AFTER_RENT.map((field) => toAmount(charges[field.key])),
      charges.dutyReceiptNo || "",
      item.others,
      othersDetail,
      item.total,
    ];
  });
  return { headers, data };
}

const moneyCell = (value: unknown) =>
  toAmount(value) ? formatMoney(toAmount(value)) : "—";

export function BlChargesView({
  items,
  shippingLines,
  shippingLineFilter,
  onShippingLineFilterChange,
}: {
  items: BlChargeRow[];
  shippingLines: ShippingLine[];
  shippingLineFilter: string;
  onShippingLineFilterChange: (id: string) => void;
}) {
  const navigate = useNavigate();
  const filterName =
    shippingLines.find((line) => line._id === shippingLineFilter)?.name || "";
  const grandTotal = items.reduce((sum, item) => sum + item.total, 0);
  const withCharges = items.filter((item) => item.total > 0).length;
  const rowId = (item: BlChargeRow) =>
    String(item.assignment?._id || item.assignment?.blNo || "");

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [printSelectedOnly, setPrintSelectedOnly] = useState(false);
  const selectedItems = useMemo(() => {
    const ids = new Set(selectedIds);
    return items.filter((item) => ids.has(rowId(item)));
  }, [items, selectedIds]);
  const allSelected =
    items.length > 0 && selectedItems.length === items.length;

  const toggleRow = (item: BlChargeRow, checked: boolean) => {
    const id = rowId(item);
    setSelectedIds((prev) =>
      checked ? [...prev.filter((value) => value !== id), id] : prev.filter((value) => value !== id)
    );
  };

  const toggleAll = (checked: boolean) =>
    setSelectedIds(checked ? items.map(rowId) : []);

  const printSelected = async () => {
    if (!selectedItems.length) return;
    setPrintSelectedOnly(true);
    await nextPaint();
    handlePrint(brandFile("Assignment-blcharges-Selected"));
    setPrintSelectedOnly(false);
  };

  const printItems = printSelectedOnly ? selectedItems : items;
  const printTotal = printItems.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="space-y-4">
      <style>{"@media print { @page { size: A4 landscape; margin: 8mm; } }"}</style>
      <BlChargesPrint
        items={printItems}
        grandTotal={printTotal}
        filterName={filterName}
      />
      <div className="space-y-4 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Shipping line</span>
        <div className="w-full sm:w-64">
          <ShippingLineSelect
            shippingLines={shippingLines}
            value={shippingLineFilter}
            onChange={onShippingLineFilterChange}
            allLabel="All shipping lines"
          />
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={allSelected}
              onCheckedChange={(checked) => toggleAll(Boolean(checked))}
              aria-label="Select all BLs"
            />
            Select all
          </label>
          {selectedItems.length ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={() => setSelectedIds([])}
            >
              Clear
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            className="h-8"
            disabled={!selectedItems.length}
            onClick={printSelected}
          >
            <Printer className="h-4 w-4" />
            Print selected ({selectedItems.length})
          </Button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="BLs" value={String(items.length)} />
        <KpiCard
          label="BLs with charges"
          value={String(withCharges)}
          hint={`${items.length - withCharges} without charges`}
        />
        <KpiCard label="BL charges total" value={formatMoney(grandTotal)} />
        <KpiCard
          label="Average per BL"
          value={formatMoney(withCharges ? grandTotal / withCharges : 0)}
        />
      </div>

      <ReportTable
        rows={items}
        empty="No BLs in this range."
        pageSize={100}
        rowKey={(item) => String(item.assignment?._id || item.assignment?.blNo)}
        columns={[
          {
            key: "select",
            label: "",
            className: "w-8",
            cell: (item) => (
              <Checkbox
                checked={selectedIds.includes(rowId(item))}
                onCheckedChange={(checked) => toggleRow(item, Boolean(checked))}
                aria-label={`Select BL ${item.assignment?.blNo || ""}`}
              />
            ),
          },
          {
            key: "bl",
            label: "BL",
            cell: (item) => (
              <button
                type="button"
                className="font-mono text-xs font-semibold hover:underline"
                onClick={() => navigate(`/assignment/${item.assignment?._id}`)}
              >
                {item.assignment?.blNo || "—"}
              </button>
            ),
          },
          {
            key: "shippingLine",
            label: "Shipping Line",
            cell: (item) => item.shippingLineName || "—",
          },
          {
            key: "impNo",
            label: "IMP No",
            cell: (item) => (
              <span className="whitespace-nowrap">{item.charges?.impNo || "—"}</span>
            ),
          },
          {
            key: "cusdec",
            label: "Cusdec",
            cell: (item) => (
              <div className="whitespace-nowrap">
                <p className="text-sm">{item.assignment?.cusdecNo || "—"}</p>
                <p className="text-xs text-muted-foreground">
                  {item.assignment?.cusdecDate
                    ? formatDate(item.assignment.cusdecDate)
                    : "—"}
                </p>
              </div>
            ),
          },
          {
            key: "regNo",
            label: "Reg No",
            cell: (item) => item.assignment?.regNo || "—",
          },
          {
            key: "item",
            label: "Item",
            cell: (item) => item.assignment?.item || "—",
          },
          {
            key: "parties",
            label: "Exporter / Importer",
            cell: (item) => (
              <div>
                <p className="text-sm">{item.assignment?.exporter || "—"}</p>
                <p className="text-xs text-muted-foreground">
                  {item.assignment?.importer || "—"}
                </p>
              </div>
            ),
          },
          {
            key: "containers",
            label: "Containers",
            align: "right",
            cell: (item) => item.containers,
          },
          ...SINGLE_BEFORE_RENT.map((field) => ({
            key: field.key,
            label: field.label,
            align: "right" as const,
            cell: (item: BlChargeRow) =>
              moneyCell(item.charges?.[field.key]),
          })),
          {
            key: "portRent",
            label: "Port Rent",
            align: "right",
            cell: (item) => (
              <RentCell
                rows={item.charges?.portRent}
                total={item.portRent}
              />
            ),
          },
          {
            key: "shippingRent",
            label: "Shipping Rent",
            align: "right",
            cell: (item) => (
              <RentCell
                rows={item.charges?.shippingRent}
                total={item.shippingRent}
              />
            ),
          },
          ...SINGLE_AFTER_RENT.map((field) => ({
            key: field.key,
            label: field.label,
            align: "right" as const,
            cell: (item: BlChargeRow) =>
              field.key === "duty" && item.charges?.dutyReceiptNo ? (
                <div>
                  <p>{moneyCell(item.charges?.[field.key])}</p>
                  <p className="whitespace-nowrap text-xs text-muted-foreground">
                    Rcpt: {item.charges.dutyReceiptNo}
                  </p>
                </div>
              ) : (
                moneyCell(item.charges?.[field.key])
              ),
          })),
          {
            key: "others",
            label: "Others",
            align: "right",
            cell: (item) => {
              const list: any[] = Array.isArray(item.charges?.others)
                ? item.charges.others
                : [];
              if (!list.length) return "—";
              return (
                <div className="space-y-0.5">
                  {list.map((row, index) => (
                    <p key={row?._id || index} className="whitespace-nowrap text-xs">
                      <span className="text-muted-foreground">
                        {row?.name || "Other"}:
                      </span>{" "}
                      {formatMoney(toAmount(row?.amount))}
                    </p>
                  ))}
                </div>
              );
            },
          },
          {
            key: "total",
            label: "Total",
            align: "right",
            cell: (item) => (
              <span className="font-semibold">{formatMoney(item.total)}</span>
            ),
          },
        ]}
      />

      <div className="flex justify-end text-sm">
        <span className="text-muted-foreground">Grand total:</span>
        <span className="ml-2 font-semibold">{formatMoney(grandTotal)}</span>
      </div>
      </div>
    </div>
  );
}

const PRINT_SHORT_LABELS: Record<string, string> = {
  doCharges: "DO",
  containerDeposit: "Cont. Deposit",
  slpaCharges: "SLPA",
  slsiCharge: "SLSI",
  rctCharges: "RCT",
  duty: "Duty",
  clearingFee: "Clearing Fee",
  transport: "Transport",
  transportCommission: "Trans. Comm.",
  otCharges: "OT",
};

function BlChargesPrint({
  items,
  grandTotal,
  filterName,
}: {
  items: BlChargeRow[];
  grandTotal: number;
  filterName?: string;
}) {
  const chargeColumns: Array<{
    key: string;
    label: string;
    value: (item: BlChargeRow) => number;
    rows?: (item: BlChargeRow) => any[];
    note?: (item: BlChargeRow) => string;
  }> = [
    ...SINGLE_BEFORE_RENT.map((field) => ({
      key: field.key,
      label: PRINT_SHORT_LABELS[field.key] || field.label,
      value: (item: BlChargeRow) =>
        toAmount(item.charges?.[field.key]),
    })),
    {
      key: "portRent",
      label: "Port Rent",
      value: (item) => item.portRent,
      rows: (item) => rentList(item.charges?.portRent),
    },
    {
      key: "shippingRent",
      label: "Shipping Rent",
      value: (item) => item.shippingRent,
      rows: (item) => rentList(item.charges?.shippingRent),
    },
    ...SINGLE_AFTER_RENT.map((field) => ({
      key: field.key,
      label: PRINT_SHORT_LABELS[field.key] || field.label,
      value: (item: BlChargeRow) =>
        toAmount(item.charges?.[field.key]),
      note:
        field.key === "duty"
          ? (item: BlChargeRow) =>
              item.charges?.dutyReceiptNo
                ? `Rcpt: ${item.charges.dutyReceiptNo}`
                : ""
          : undefined,
    })),
  ];
  const cell = "border border-black/40 px-1 py-0.5 align-top";
  const num = `${cell} text-right tabular-nums whitespace-nowrap`;
  const containers = items.reduce((sum, item) => sum + item.containers, 0);
  const othersTotal = items.reduce((sum, item) => sum + item.others, 0);

  return (
    <div className="hidden text-black print:block">
      <div className="mb-2 flex items-end justify-between text-[10px]">
        <p className="text-sm font-bold">
          BL Charges Report (LKR)
          {filterName ? ` · ${filterName}` : ""}
        </p>
        <p>
          {items.length} BLs · Printed {formatDate(new Date().toISOString())}
        </p>
      </div>
      {items.length ? (
        <table className="w-full border-collapse text-[8px] leading-tight">
          <thead>
            <tr className="bg-black/5">
              <th className={`${cell} text-left`}>BL No / Shipping Line</th>
              <th className={`${cell} text-left`}>IMP No</th>
              <th className={`${cell} text-left`}>Cusdec No / Date</th>
              <th className={`${cell} text-left`}>Reg No</th>
              <th className={`${cell} text-left`}>Item</th>
              <th className={`${cell} text-left`}>Exporter / Importer</th>
              <th className={`${cell} text-right`}>Cntrs</th>
              {chargeColumns.map((column) => (
                <th key={column.key} className={`${cell} text-right`}>
                  {column.label}
                </th>
              ))}
              <th className={`${cell} text-left`}>Others</th>
              <th className={`${cell} text-right`}>Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const a = item.assignment || {};
              const others: any[] = Array.isArray(item.charges?.others)
                ? item.charges.others
                : [];
              return (
                <tr
                  key={String(a._id || a.blNo)}
                  className="break-inside-avoid"
                >
                  <td className={cell}>
                    <span className="font-semibold">{a.blNo || "—"}</span>
                    {item.shippingLineName ? (
                      <>
                        <br />
                        {item.shippingLineName}
                      </>
                    ) : null}
                  </td>
                  <td className={cell}>{item.charges?.impNo || "—"}</td>
                  <td className={cell}>
                    {a.cusdecNo || "—"}
                    <br />
                    {a.cusdecDate ? formatDate(a.cusdecDate) : "—"}
                  </td>
                  <td className={cell}>{a.regNo || "—"}</td>
                  <td className={cell}>{a.item || "—"}</td>
                  <td className={cell}>
                    {a.exporter || "—"}
                    <br />
                    {a.importer || "—"}
                  </td>
                  <td className={num}>{item.containers}</td>
                  {chargeColumns.map((column) => {
                    const rentRows = column.rows?.(item) || [];
                    return (
                      <td key={column.key} className={num}>
                        {rentRows.some((row) => row?.date) ? (
                          <>
                            {rentRows.map((row, index) => (
                              <div key={row?._id || index}>
                                {row?.date ? `${formatDate(row.date)}: ` : ""}
                                {formatMoneyCompact(toAmount(row?.amount))}
                              </div>
                            ))}
                            {rentRows.length > 1 ? (
                              <div className="font-semibold">
                                {formatMoneyCompact(column.value(item))}
                              </div>
                            ) : null}
                          </>
                        ) : (
                          <>
                            {formatMoneyCompact(column.value(item))}
                            {column.note?.(item) ? (
                              <div className="text-[7px]">{column.note(item)}</div>
                            ) : null}
                          </>
                        )}
                      </td>
                    );
                  })}
                  <td className={cell}>
                    {others.length
                      ? others.map((row, index) => (
                          <div key={row?._id || index} className="whitespace-nowrap">
                            {row?.name || "Other"}:{" "}
                            {formatMoneyCompact(toAmount(row?.amount), {
                              dashZero: false,
                            })}
                          </div>
                        ))
                      : "—"}
                  </td>
                  <td className={`${num} font-semibold`}>
                    {formatMoneyCompact(item.total, { dashZero: false })}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-black/5 font-bold">
              <td className={cell} colSpan={6}>
                Total
              </td>
              <td className={num}>{containers}</td>
              {chargeColumns.map((column) => (
                <td key={column.key} className={num}>
                  {formatMoneyCompact(
                    items.reduce((sum, item) => sum + column.value(item), 0)
                  )}
                </td>
              ))}
              <td className={num}>{formatMoneyCompact(othersTotal)}</td>
              <td className={num}>
                {formatMoneyCompact(grandTotal, { dashZero: false })}
              </td>
            </tr>
          </tfoot>
        </table>
      ) : (
        <p className="text-xs">No BLs in this range.</p>
      )}
    </div>
  );
}
