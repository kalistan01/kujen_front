import { roundMoney, toAmount } from "./financials";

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
