import PrintBlTable from "./PrintBlTable";
import PrintContainersTable from "./PrintContainersTable";
import PrintSummaryTable from "./PrintSummaryTable";
import { brand } from "@/lib/brand";
import { canViewBlCharges } from "@/lib/permissions";
import { shippingLineIdOf, useShippingLines } from "@/hooks/useShippingLines";
import {
  blChargeAmountText,
  blChargeLines,
  blChargesTotal,
  effectiveBlCharges,
} from "../lib/blCharges";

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

function AssignmentPrint({
  assignment,
  containerIds,
  title,
}: {
  assignment: any;
  containerIds?: string[] | null;
  title?: string;
}) {
  const allContainers = (assignment?.containers || []).filter(
    (c: any) => c && (c.containerNo || c._id)
  );
  const idSet = new Set((containerIds || []).map(String));
  const containers = idSet.size
    ? allContainers.filter((c: any) => idSet.has(String(c._id)))
    : allContainers;
  const status = (assignment?.status || "pending").replace(/-/g, " ");
  const blCharges = effectiveBlCharges(assignment);
  const blLines = blChargeLines(blCharges);
  const { nameById: shippingLineNames } = useShippingLines();
  const shippingLineName =
    shippingLineNames.get(shippingLineIdOf(blCharges.shippingLine)) || "";

  return (
    <div className="hidden print:block print-document print-wide">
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
          <em>{title || status}</em>
        </div>
      </header>

      <section>
        <h2>BL details</h2>
        <PrintBlTable assignments={[assignment]} />
      </section>

      <section>
        <h2>
          {title
            ? `${title} (${containers.length})`
            : `Containers (${containers.length})`}
          {containers.length ? " · amounts in Rs" : ""}
        </h2>
        {containers.length === 0 ? (
          <p className="print-empty">No containers added.</p>
        ) : (
          <PrintContainersTable containers={containers} />
        )}
      </section>

      <section>
        <h2>Total summary</h2>
        <PrintSummaryTable containers={containers} />
      </section>

      {!title && canViewBlCharges() ? (
        <section>
          <h2>BL charges · amounts in LKR</h2>
          <p style={{ margin: "0 0 6px", fontSize: "10px" }}>
            <strong>IMP No:</strong> {blCharges.impNo || "—"}
            {"   ·   "}
            <strong>Shipping Line:</strong> {shippingLineName || "—"}
          </p>
          {blLines.length === 0 ? (
            <p className="print-empty">No BL charges entered.</p>
          ) : (
            <table className="print-table" style={{ width: "60%", fontSize: "9px" }}>
              <thead>
                <tr>
                  <th className="idx">#</th>
                  <th>Description</th>
                  <th className="num">Amount (LKR)</th>
                </tr>
              </thead>
              <tbody>
                {blLines.map((line, index) => (
                  <tr key={`${line.label}-${index}`}>
                    <td className="idx">{index + 1}</td>
                    <td>
                      {line.label}
                      {line.note ? (
                        <span className="print-subdate">{line.note}</span>
                      ) : null}
                    </td>
                    <td className="num">{blChargeAmountText(line.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2}>Total BL Charges</td>
                  <td className="num">
                    {blChargeAmountText(blChargesTotal(blCharges))}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </section>
      ) : null}

      <p className="print-note">
        Printed on {formatDateTime(new Date().toISOString())} · {brand.name}{" "}
        {brand.tagline}
      </p>
    </div>
  );
}

export default AssignmentPrint;
