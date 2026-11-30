import { useNavigate } from "react-router-dom";
import { formatDate } from "@/pages/assignment/lib/dates";
import {
  formatMoney,
  formatMoneyCompact,
  toAmount,
} from "@/pages/assignment/lib/financials";
import {
  SINGLE_FIELDS,
  blChargesTotal,
  sumRows,
} from "@/pages/assignment/lib/blCharges";
import { KpiCard, ReportTable } from "./shared";
import type { ContainerRow } from "./lib";

export type BlChargeRow = {
  assignment: any;
  containers: number;
  portRent: number;
  shippingRent: number;
  others: number;
  total: number;
};

const SINGLE_BEFORE_RENT = SINGLE_FIELDS.slice(0, 5);
const SINGLE_AFTER_RENT = SINGLE_FIELDS.slice(5);

export function blChargeRows(rows: ContainerRow[]): BlChargeRow[] {
  const map = new Map<string, BlChargeRow>();
  rows.forEach((row) => {
    const key = String(row.assignment?._id || row.assignment?.blNo || "");
    if (!key) return;
    const existing = map.get(key);
    if (existing) {
      existing.containers += 1;
      return;
    }
    const charges = row.assignment?.blCharges || {};
    map.set(key, {
      assignment: row.assignment,
      containers: 1,
      portRent: sumRows(charges.portRent),
      shippingRent: sumRows(charges.shippingRent),
      others: sumRows(charges.others),
      total: blChargesTotal(charges),
    });
  });
  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

export function blChargesCsv(items: BlChargeRow[]) {
  const headers = [
    "BL",
    "Cusdec Date",
    "Cusdec No",
    "Reg No",
    "Item",
    "Exporter",
    "Importer",
    "Containers",
    ...SINGLE_BEFORE_RENT.map((field) => field.label),
    "Port Rent",
    "Shipping Rent",
    ...SINGLE_AFTER_RENT.map((field) => field.label),
    "Others",
    "Others Detail",
    "Total",
  ];
  const data = items.map((item) => {
    const a = item.assignment || {};
    const charges = a.blCharges || {};
    const othersDetail = (Array.isArray(charges.others) ? charges.others : [])
      .map((row: any) => `${row?.name || "Other"}: ${toAmount(row?.amount)}`)
      .join("; ");
    return [
      a.blNo || "",
      a.cusdecDate ? formatDate(a.cusdecDate) : "",
      a.cusdecNo || "",
      a.regNo || "",
      a.item || "",
      a.exporter || "",
      a.importer || "",
      item.containers,
      ...SINGLE_BEFORE_RENT.map((field) => toAmount(charges[field.key])),
      item.portRent,
      item.shippingRent,
      ...SINGLE_AFTER_RENT.map((field) => toAmount(charges[field.key])),
      item.others,
      othersDetail,
      item.total,
    ];
  });
  return { headers, data };
}

const moneyCell = (value: unknown) =>
  toAmount(value) ? formatMoney(toAmount(value)) : "—";

export function BlChargesView({ items }: { items: BlChargeRow[] }) {
  const navigate = useNavigate();
  const grandTotal = items.reduce((sum, item) => sum + item.total, 0);
  const withCharges = items.filter((item) => item.total > 0).length;

  return (
    <div className="space-y-4">
      <style>{"@media print { @page { size: A4 landscape; margin: 8mm; } }"}</style>
      <BlChargesPrint items={items} grandTotal={grandTotal} />
      <div className="space-y-4 print:hidden">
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
              moneyCell(item.assignment?.blCharges?.[field.key]),
          })),
          {
            key: "portRent",
            label: "Port Rent",
            align: "right",
            cell: (item) => moneyCell(item.portRent),
          },
          {
            key: "shippingRent",
            label: "Shipping Rent",
            align: "right",
            cell: (item) => moneyCell(item.shippingRent),
          },
          ...SINGLE_AFTER_RENT.map((field) => ({
            key: field.key,
            label: field.label,
            align: "right" as const,
            cell: (item: BlChargeRow) =>
              moneyCell(item.assignment?.blCharges?.[field.key]),
          })),
          {
            key: "others",
            label: "Others",
            align: "right",
            cell: (item) => {
              const list: any[] = Array.isArray(item.assignment?.blCharges?.others)
                ? item.assignment.blCharges.others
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
};

function BlChargesPrint({
  items,
  grandTotal,
}: {
  items: BlChargeRow[];
  grandTotal: number;
}) {
  const chargeColumns: Array<{
    key: string;
    label: string;
    value: (item: BlChargeRow) => number;
  }> = [
    ...SINGLE_BEFORE_RENT.map((field) => ({
      key: field.key,
      label: PRINT_SHORT_LABELS[field.key] || field.label,
      value: (item: BlChargeRow) =>
        toAmount(item.assignment?.blCharges?.[field.key]),
    })),
    { key: "portRent", label: "Port Rent", value: (item) => item.portRent },
    {
      key: "shippingRent",
      label: "Shipping Rent",
      value: (item) => item.shippingRent,
    },
    ...SINGLE_AFTER_RENT.map((field) => ({
      key: field.key,
      label: PRINT_SHORT_LABELS[field.key] || field.label,
      value: (item: BlChargeRow) =>
        toAmount(item.assignment?.blCharges?.[field.key]),
    })),
  ];
  const cell = "border border-black/40 px-1 py-0.5 align-top";
  const num = `${cell} text-right tabular-nums whitespace-nowrap`;
  const containers = items.reduce((sum, item) => sum + item.containers, 0);
  const othersTotal = items.reduce((sum, item) => sum + item.others, 0);

  return (
    <div className="hidden text-black print:block">
      <div className="mb-2 flex items-end justify-between text-[10px]">
        <p className="text-sm font-bold">BL Charges Report (LKR)</p>
        <p>
          {items.length} BLs · Printed {formatDate(new Date().toISOString())}
        </p>
      </div>
      {items.length ? (
        <table className="w-full border-collapse text-[8px] leading-tight">
          <thead>
            <tr className="bg-black/5">
              <th className={`${cell} text-left`}>BL No</th>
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
              const others: any[] = Array.isArray(a.blCharges?.others)
                ? a.blCharges.others
                : [];
              return (
                <tr
                  key={String(a._id || a.blNo)}
                  className="break-inside-avoid"
                >
                  <td className={`${cell} font-semibold`}>{a.blNo || "—"}</td>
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
                  {chargeColumns.map((column) => (
                    <td key={column.key} className={num}>
                      {formatMoneyCompact(column.value(item))}
                    </td>
                  ))}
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
              <td className={cell} colSpan={5}>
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
