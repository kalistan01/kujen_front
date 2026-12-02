import { brand } from "@/lib/brand";
import {
  blChargeAmountText as amountText,
  blChargeLines as chargeLines,
  blChargesTotal,
  effectiveBlCharges,
} from "../lib/blCharges";
import { formatDate } from "../lib/dates";
import { shippingLineIdOf, useShippingLines } from "@/hooks/useShippingLines";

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

const STYLES = `
.blst { color: #0f1f3d; font-size: 12px; line-height: 1.35;
  border: 1.5px solid hsl(var(--brand-navy)); border-radius: 14px; padding: 16px 18px 12px; }
.blst * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.blst-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.blst-brand { display: flex; align-items: center; gap: 12px; }
.blst-brand img { height: 58px; width: auto; object-fit: contain; }
.blst-brand h1 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 0.02em;
  text-transform: uppercase; color: hsl(var(--brand-navy)); }
.blst-brand p { margin: 2px 0 0; font-size: 11px; font-weight: 700; letter-spacing: 0.3em;
  text-transform: uppercase; color: hsl(var(--brand-navy)); }
.blst-contact { border-left: 2px solid hsl(var(--brand-navy)); padding-left: 14px; font-size: 12px; max-width: 230px; }
.blst-contact div { display: flex; gap: 6px; align-items: flex-start; }
.blst-contact div + div { margin-top: 3px; }
.blst-contact strong { font-size: 14px; }
.blst-contact svg { flex-shrink: 0; margin-top: 2px; color: hsl(var(--brand-navy)); }
.blst-title { margin: 12px 0 10px; background: hsl(var(--brand-navy)); color: #fff;
  text-align: center; font-size: 19px; font-weight: 800; letter-spacing: 0.04em;
  border-radius: 8px; padding: 5px 0; }
.blst-info { display: grid; grid-template-columns: 1fr 1fr; gap: 0 18px;
  background: hsl(var(--brand-h) 70% 97%); border: 1px solid hsl(var(--brand-h) 45% 85%);
  border-radius: 10px; padding: 8px 14px; margin-bottom: 10px; }
.blst-info > div:first-child { border-right: 1.5px solid hsl(var(--brand-h) 30% 70%); }
.blst-info dl { display: grid; grid-template-columns: max-content 12px 1fr; margin: 0; row-gap: 3px; }
.blst-info dt { font-weight: 700; }
.blst-info dd { margin: 0; }
.blst-table { width: 100%; border-collapse: separate; border-spacing: 0;
  border: 1px solid #b9c2d3; border-radius: 10px; overflow: hidden; }
.blst-table th { background: hsl(var(--brand-navy)); color: #fff; font-weight: 700;
  padding: 6px 8px; font-size: 12.5px; }
.blst-table td { border-top: 1px solid #c9d0dc; padding: 5px 8px; font-weight: 600; }
.blst-table td + td, .blst-table th + th { border-left: 1px solid #c9d0dc; }
.blst-table tr { break-inside: avoid; page-break-inside: avoid; }
.blst-table .idx { width: 7%; text-align: center; }
.blst-table .amt { width: 24%; text-align: right; font-variant-numeric: tabular-nums; }
.blst-table .chk { width: 8%; text-align: center; }
.blst-box { display: inline-block; width: 14px; height: 14px; border: 1.5px solid #1f2937;
  border-radius: 3px; vertical-align: middle; }
.blst-th-box { border-color: #fff; }
.blst-note { display: inline-block; margin-top: 2px; padding: 1px 8px; border-radius: 6px;
  background: hsl(var(--brand-h) 70% 90%); font-size: 10.5px; font-weight: 600; }
.blst-total { display: flex; margin-top: 8px; border: 1px solid hsl(var(--brand-navy));
  border-radius: 8px; overflow: hidden; font-weight: 800; break-inside: avoid; }
.blst-total span:first-child { flex: 1; background: hsl(var(--brand-h) 70% 88%);
  padding: 6px 14px; font-size: 16px; }
.blst-total span:last-child { width: 32%; background: hsl(var(--brand-navy)); color: #fff;
  padding: 6px 14px; text-align: right; font-size: 18px; font-variant-numeric: tabular-nums; }
.blst-remarks { margin-top: 12px; border: 1px solid #b9c2d3; border-radius: 8px;
  padding: 6px 12px; height: 70px; font-weight: 700; break-inside: avoid; }
.blst-sign { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 26px; break-inside: avoid; }
.blst-sign div { text-align: center; padding: 0 16px; font-weight: 700; }
.blst-sign div + div { border-left: 1.5px solid #9aa4b5; }
.blst-sign i { display: block; height: 34px; border-bottom: 1.5px solid #1f2937; margin-top: 4px; }
.blst-printed { margin: 16px 0 0; font-size: 11px; color: #334155; }
`;

function BlChargesPrint({ assignment }: { assignment: any }) {
  const charges = effectiveBlCharges(assignment);
  const { nameById } = useShippingLines();
  const lines = chargeLines(charges);
  const total = blChargesTotal(charges);
  const info = (label: string, value?: string) => (
    <>
      <dt>{label}</dt>
      <dd>:</dd>
      <dd>{value || "—"}</dd>
    </>
  );

  return (
    <div className="hidden print:block">
      <style>{STYLES}</style>
      <div className="blst">
        <header className="blst-head">
          <div className="blst-brand">
            <img src={brand.logo} alt="" />
            <div>
              <h1>{brand.name}</h1>
              <p>{brand.tagline}</p>
            </div>
          </div>
          <div className="blst-contact">
            <div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
              </svg>
              <strong>{brand.phone}</strong>
            </div>
            <div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
              </svg>
              <span>{brand.address}</span>
            </div>
          </div>
        </header>

        <div className="blst-title">BL CHARGES STATEMENT</div>

        <section className="blst-info">
          <div>
            <dl>
              {info("BL No", assignment?.blNo)}
              {info("IMP No", charges.impNo)}
              {info(
                "Shipping Line",
                nameById.get(shippingLineIdOf(charges.shippingLine))
              )}
              {info("Cusdec No", assignment?.cusdecNo)}
              {info(
                "Cusdec Date",
                assignment?.cusdecDate ? formatDate(assignment.cusdecDate) : ""
              )}
              {info("Reg No", assignment?.regNo)}
            </dl>
          </div>
          <div>
            <dl>
              {info(
                "FCL Due Date",
                assignment?.fclDueDate ? formatDate(assignment.fclDueDate) : ""
              )}
              {info("Item", assignment?.item)}
              {info("Exporter", assignment?.exporter)}
              {info("Importer", assignment?.importer)}
            </dl>
          </div>
        </section>

        <table className="blst-table">
          <thead>
            <tr>
              <th className="idx">#</th>
              <th>Description</th>
              <th className="amt" style={{ textAlign: "center" }}>
                Amount (LKR)
              </th>
              <th className="chk">
                <span className="blst-box blst-th-box" />
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.length ? (
              lines.map((line, index) => (
                <tr key={`${line.label}-${index}`}>
                  <td className="idx">{index + 1}</td>
                  <td>
                    {line.label}
                    {line.note ? (
                      <>
                        <br />
                        <span className="blst-note">{line.note}</span>
                      </>
                    ) : null}
                  </td>
                  <td className="amt">{amountText(line.amount)}</td>
                  <td className="chk">
                    <span className="blst-box" />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} style={{ textAlign: "center", padding: "14px" }}>
                  No BL charges entered.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="blst-total">
          <span>Total BL Charges (LKR)</span>
          <span>{amountText(total)}</span>
        </div>

        <div className="blst-remarks">Remarks :</div>

        <div className="blst-sign">
          <div>
            Prepared By
            <i />
          </div>
          <div>
            Checked By
            <i />
          </div>
          <div>
            Approved By
            <i />
          </div>
        </div>

        <p className="blst-printed">
          Printed On : {formatDateTime(new Date().toISOString())}
        </p>
      </div>
    </div>
  );
}

export default BlChargesPrint;
