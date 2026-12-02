import {
  CHARGE_FIELDS,
  getAssignmentFinancials,
  roundMoney,
  toAmount,
} from "./financials";
import { canSeeField } from "@/lib/permissions";
import { formatDate } from "./dates";

export const SINGLE_FIELDS = [
  { key: "doCharges", label: "DO Charges" },
  { key: "containerDeposit", label: "Container Deposit" },
  { key: "slpaCharges", label: "SLPA Charges" },
  { key: "slsiCharge", label: "SLSI Charge" },
  { key: "rctCharges", label: "RCT Charges" },
  { key: "duty", label: "Duty" },
  { key: "clearingFee", label: "Clearing Fee" },
  { key: "transport", label: "Transport" },
  { key: "transportCommission", label: "Transport Commission" },
] as const;

export const sumRows = (list: any) =>
  (Array.isArray(list) ? list : []).reduce(
    (total: number, row: any) => total + toAmount(row?.amount),
    0
  );

export const blChargesTotal = (charges: any) => {
  if (!charges) return 0;
  const singles = SINGLE_FIELDS.reduce(
    (total, { key }) => total + toAmount(charges[key]),
    0
  );
  return roundMoney(
    singles +
      sumRows(charges.portRent) +
      sumRows(charges.shippingRent) +
      sumRows(charges.others)
  );
};

/** Transport always equals the Financial Summary total of the containers. */
export const transportFromSummary = (assignment: any) =>
  getAssignmentFinancials(assignment?.containers || [], {
    chargeFields: CHARGE_FIELDS.filter((field) => canSeeField(field.key)),
  }).total;

/** Saved BL charges with Transport taken from the Financial Summary total. */
export const effectiveBlCharges = (assignment: any) => ({
  ...(assignment?.blCharges || {}),
  transport: transportFromSummary(assignment),
});

export const blChargeAmountText = (value: number) =>
  roundMoney(toAmount(value)).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export type BlChargeLine = { label: string; note?: string; amount: number };

export function blChargeLines(charges: any): BlChargeLine[] {
  const lines: BlChargeLine[] = [];
  const single = (key: string) => {
    const field = SINGLE_FIELDS.find((item) => item.key === key);
    if (!field) return;
    lines.push({
      label: field.label,
      note:
        key === "duty" && charges?.dutyReceiptNo
          ? `Receipt No: ${charges.dutyReceiptNo}`
          : undefined,
      amount: toAmount(charges?.[key]),
    });
  };
  const list = (label: string, rows: any) => {
    (Array.isArray(rows) ? rows : []).forEach((row: any, index: number) =>
      lines.push({
        label: `${label} ${index + 1}`,
        note: row?.date ? formatDate(row.date) : undefined,
        amount: toAmount(row?.amount),
      })
    );
  };

  ["doCharges", "containerDeposit", "slpaCharges", "slsiCharge", "rctCharges"].forEach(single);
  list("Port Rent", charges?.portRent);
  list("Shipping Rent", charges?.shippingRent);
  ["duty", "clearingFee", "transport", "transportCommission"].forEach(single);
  (Array.isArray(charges?.others) ? charges.others : []).forEach((row: any) =>
    lines.push({ label: row?.name || "Other", amount: toAmount(row?.amount) })
  );
  return lines.filter((line) => line.amount > 0);
}
