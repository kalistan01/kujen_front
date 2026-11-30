import PrintBlTable from "./PrintBlTable";
import { brand } from "@/lib/brand";
import { formatMoney, toAmount } from "../lib/financials";
import { SINGLE_FIELDS, blChargesTotal } from "../lib/blCharges";

const formatDateTime = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

type Line = { label: string; amount: number };

function chargeLines(charges: any): Line[] {
  const lines: Line[] = [];
  const single = (key: string) => {
    const field = SINGLE_FIELDS.find((item) => item.key === key);
    if (field) lines.push({ label: field.label, amount: toAmount(charges?.[key]) });
  };
  const list = (label: string, rows: any) => {
    const items: any[] = Array.isArray(rows) ? rows : [];
    if (!items.length) {
      lines.push({ label, amount: 0 });
      return;
    }
    items.forEach((row, index) =>
      lines.push({
        label: items.length > 1 ? `${label} ${index + 1}` : label,
        amount: toAmount(row?.amount),
      })
    );
  };

  ["doCharges", "containerDeposit", "slpaCharges", "slsiCharge", "rctCharges"].forEach(single);
  list("Port Rent", charges?.portRent);
  list("Shipping Rent", charges?.shippingRent);
  ["duty", "clearingFee", "transport", "transportCommission"].forEach(single);
  (Array.isArray(charges?.others) ? charges.others : []).forEach((row: any) =>
    lines.push({
      label: `Other - ${row?.name || "Other"}`,
      amount: toAmount(row?.amount),
    })
  );
  return lines;
}

function BlChargesPrint({ assignment }: { assignment: any }) {
  const charges = assignment?.blCharges || {};
  const lines = chargeLines(charges);
  const total = blChargesTotal(charges);

  return (
    <div className="hidden print:block print-document">
      <header className="print-hero">
        <div className="print-brand">
          <div className="print-mark">{brand.mark}</div>
          <div>
            <h1>{brand.name}</h1>
            <p>{brand.tagline}</p>
          </div>
        </div>
        <div className="print-bl">
          <span>Bill of Lading</span>
          <strong>{assignment?.blNo || "—"}</strong>
          <em>BL charges</em>
        </div>
      </header>

      <section>
        <h2>BL details</h2>
        <PrintBlTable assignments={[assignment]} />
      </section>

      <section>
        <h2>BL charges (LKR)</h2>
        <table className="print-table" style={{ fontSize: "10px" }}>
          <thead>
            <tr>
              <th style={{ width: "4%" }}>#</th>
              <th>Charge</th>
              <th className="num" style={{ width: "30%" }}>
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr key={`${line.label}-${index}`}>
                <td className="idx">{index + 1}</td>
                <td>{line.label}</td>
                <td className="num">
                  {line.amount ? formatMoney(line.amount) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>Total</td>
              <td className="num">{formatMoney(total)}</td>
            </tr>
          </tfoot>
        </table>
      </section>

      <p className="print-note">
        Printed on {formatDateTime(new Date().toISOString())} · {brand.name}{" "}
        {brand.tagline}
      </p>
    </div>
  );
}

export default BlChargesPrint;
