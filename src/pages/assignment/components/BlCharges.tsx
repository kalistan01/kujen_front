import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Edit, Loader2, Plus, Printer, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/apiError";
import { canEditAssignments } from "@/lib/permissions";
import baseUrl from "@/api/baseUrl";
import { formatMoney, toAmount, todayDateInput } from "../lib/financials";
import {
  SINGLE_FIELDS,
  blChargesTotal,
  effectiveBlCharges,
  sumRows,
} from "../lib/blCharges";
import { formatDate } from "../lib/dates";
import ShippingLineSelect from "./ShippingLineSelect";
import { shippingLineIdOf, useShippingLines } from "@/hooks/useShippingLines";

type RentRow = { date: string; amount: string };
type OtherRow = { name: string; amount: string };

const emptyRent = (): RentRow => ({ date: todayDateInput(), amount: "" });

type SingleKey = (typeof SINGLE_FIELDS)[number]["key"];

type FormState = Record<SingleKey, string> & {
  portRent: RentRow[];
  shippingRent: RentRow[];
  others: OtherRow[];
  dutyReceiptNo: string;
  impNo: string;
  shippingLine: string;
};

const amountText = (value: unknown) => {
  const amount = toAmount(value);
  return amount ? String(amount) : "";
};

const buildForm = (charges: any): FormState => {
  const form = {} as FormState;
  SINGLE_FIELDS.forEach(({ key }) => {
    form[key] = amountText(charges?.[key]);
  });
  const rows = (list: any): RentRow[] =>
    Array.isArray(list) && list.length
      ? list.map((row: any) => ({
          date: String(row?.date || "").slice(0, 10),
          amount: amountText(row?.amount),
        }))
      : [emptyRent()];
  form.portRent = rows(charges?.portRent);
  form.shippingRent = rows(charges?.shippingRent);
  form.dutyReceiptNo = String(charges?.dutyReceiptNo || "");
  form.impNo = String(charges?.impNo || "");
  form.shippingLine = shippingLineIdOf(charges?.shippingLine);
  form.others =
    Array.isArray(charges?.others) && charges.others.length
      ? charges.others.map((row: any) => ({
          name: row?.name || "",
          amount: amountText(row?.amount),
        }))
      : [{ name: "", amount: "" }];
  return form;
};

function BlCharges({
  assignment,
  onSaved,
  onPrint,
}: {
  assignment: any;
  onSaved?: (patch: Record<string, unknown>) => void;
  onPrint?: () => void;
}) {
  const { toast } = useToast();
  const { shippingLines, nameById: shippingLineNames } = useShippingLines();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>(() => buildForm(null));

  const charges = effectiveBlCharges(assignment);
  const portRent: any[] = Array.isArray(charges.portRent) ? charges.portRent : [];
  const shippingRent: any[] = Array.isArray(charges.shippingRent)
    ? charges.shippingRent
    : [];
  const others: any[] = Array.isArray(charges.others) ? charges.others : [];
  const total = blChargesTotal(charges);
  const shippingLineName =
    shippingLineNames.get(shippingLineIdOf(charges.shippingLine)) || "";

  const handleOpen = () => {
    setForm(buildForm(charges));
    setOpen(true);
  };

  const setSingle = (key: SingleKey, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const setRow = (
    list: "portRent" | "shippingRent",
    index: number,
    field: keyof RentRow,
    value: string
  ) =>
    setForm((prev) => ({
      ...prev,
      [list]: prev[list].map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      ),
    }));

  const addRow = (list: "portRent" | "shippingRent") =>
    setForm((prev) => ({ ...prev, [list]: [...prev[list], emptyRent()] }));

  const removeRow = (list: "portRent" | "shippingRent", index: number) =>
    setForm((prev) => {
      const next = prev[list].filter((_, i) => i !== index);
      return { ...prev, [list]: next.length ? next : [emptyRent()] };
    });

  const setOther = (index: number, field: keyof OtherRow, value: string) =>
    setForm((prev) => ({
      ...prev,
      others: prev.others.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      ),
    }));

  const addOther = () =>
    setForm((prev) => ({
      ...prev,
      others: [...prev.others, { name: "", amount: "" }],
    }));

  const removeOther = (index: number) =>
    setForm((prev) => {
      const next = prev.others.filter((_, i) => i !== index);
      return { ...prev, others: next.length ? next : [{ name: "", amount: "" }] };
    });

  const handleSave = async () => {
    if (!assignment?._id) return;
    const missingName = form.others.some(
      (row) => toAmount(row.amount) > 0 && !row.name.trim()
    );
    if (missingName) {
      toast({
        title: "Name required",
        description: "Please enter a name for each other charge with an amount.",
        variant: "destructive",
      });
      return;
    }

    const payload: Record<string, unknown> = {};
    SINGLE_FIELDS.forEach(({ key }) => {
      payload[key] = toAmount(form[key]);
    });
    payload.transport = toAmount(charges.transport);
    payload.dutyReceiptNo = form.dutyReceiptNo.trim();
    payload.impNo = form.impNo.trim();
    payload.shippingLine = form.shippingLine || null;
    const rentPayload = (list: RentRow[]) =>
      list
        .map((row) => ({ date: row.date, amount: toAmount(row.amount) }))
        .filter((row) => row.amount > 0);
    payload.portRent = rentPayload(form.portRent);
    payload.shippingRent = rentPayload(form.shippingRent);
    payload.others = form.others
      .map((row) => ({ name: row.name.trim(), amount: toAmount(row.amount) }))
      .filter((row) => row.name || row.amount > 0);

    setSaving(true);
    try {
      const response = await baseUrl.patch(
        `assignlorry/${assignment._id}/bl-charges`,
        payload
      );
      onSaved?.({
        blCharges: response.data?.data?.blCharges || payload,
      });
      toast({
        title: "Success",
        description: "BL charges updated successfully.",
      });
      setOpen(false);
    } catch (error: unknown) {
      toast({
        title: "Update failed",
        description: getApiErrorMessage(
          error,
          "Could not update BL charges. Please try again."
        ),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const formTotal = blChargesTotal(form);

  const renderRentList = (label: string, rows: any[]) => (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      {rows.length ? (
        <div className="space-y-0.5">
          {rows.map((row, index) => (
            <p key={row?._id || index} className="text-sm font-medium">
              <span className="mr-1.5 text-xs font-normal text-muted-foreground">
                {label} {index + 1}
                {row?.date ? ` · ${formatDate(row.date)}` : ""}:
              </span>
              {formatMoney(row?.amount)}
            </p>
          ))}
          {rows.length > 1 ? (
            <p className="text-xs text-muted-foreground">
              Total: {formatMoney(sumRows(rows))}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm font-medium">—</p>
      )}
    </div>
  );

  const renderRentInputs = (
    label: string,
    list: "portRent" | "shippingRent"
  ) => (
    <div className="space-y-2 sm:col-span-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => addRow(list)}
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </Button>
      </div>
      {form[list].map((row, index) => (
        <div key={index} className="flex items-center gap-2">
          <span className="w-28 shrink-0 text-sm text-muted-foreground">
            {label} {index + 1}
          </span>
          <Input
            type="date"
            aria-label={`${label} ${index + 1} date`}
            className="w-40 shrink-0"
            value={row.date}
            onChange={(e) => setRow(list, index, "date", e.target.value)}
          />
          <Input
            type="number"
            min="0"
            step="0.01"
            placeholder="Amount"
            value={row.amount}
            onChange={(e) => setRow(list, index, "amount", e.target.value)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${label} row`}
            onClick={() => removeRow(list, index)}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ))}
    </div>
  );

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 py-3">
        <CardTitle className="flex flex-wrap items-baseline gap-x-2 text-base">
          BL Charges (LKR)
          {charges.impNo ? (
            <span className="text-sm font-normal text-muted-foreground">
              IMP No:{" "}
              <span className="font-medium text-foreground">{charges.impNo}</span>
            </span>
          ) : null}
          {shippingLineName ? (
            <span className="text-sm font-normal text-muted-foreground">
              Shipping Line:{" "}
              <span className="font-medium text-foreground">{shippingLineName}</span>
            </span>
          ) : null}
        </CardTitle>
        <div className="flex items-center gap-2">
          {onPrint ? (
            <Button type="button" variant="outline" size="sm" onClick={onPrint}>
              <Printer className="h-3.5 w-3.5" />
              Print
            </Button>
          ) : null}
          {canEditAssignments() ? (
            <Button type="button" variant="outline" size="sm" onClick={handleOpen}>
              <Edit className="h-3.5 w-3.5" />
              Edit
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="pb-4">
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          {SINGLE_FIELDS.slice(0, 5).map(({ key, label }) => (
            <div key={key}>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-sm font-medium">
                {toAmount(charges[key]) ? formatMoney(charges[key]) : "—"}
              </p>
            </div>
          ))}
          {renderRentList("Port Rent", portRent)}
          {renderRentList("Shipping Rent", shippingRent)}
          {SINGLE_FIELDS.slice(5).map(({ key, label }) => (
            <div key={key}>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-sm font-medium">
                {toAmount(charges[key]) ? formatMoney(charges[key]) : "—"}
              </p>
              {key === "duty" && charges.dutyReceiptNo ? (
                <p className="text-xs text-muted-foreground">
                  Receipt No: {charges.dutyReceiptNo}
                </p>
              ) : null}
            </div>
          ))}
        </div>
        {others.length ? (
          <div className="mt-4 border-t border-border/70 pt-3">
            <p className="mb-2 text-xs text-muted-foreground">Others</p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              {others.map((row, index) => (
                <div key={row?._id || index}>
                  <p className="text-xs text-muted-foreground">
                    {row?.name || "Other"}
                  </p>
                  <p className="text-sm font-medium">
                    {formatMoney(row?.amount)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
          <span className="text-sm font-medium">Total</span>
          <span className="text-sm font-semibold">{formatMoney(total)}</span>
        </div>
      </CardContent>

      <Dialog open={open} onOpenChange={(value) => !saving && setOpen(value)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Edit BL Charges (LKR)</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="bl-shippingLine">Shipping Line</Label>
              <ShippingLineSelect
                id="bl-shippingLine"
                shippingLines={shippingLines}
                value={form.shippingLine}
                onChange={(id) =>
                  setForm((prev) => ({ ...prev, shippingLine: id }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bl-impNo">IMP Number</Label>
              <Input
                id="bl-impNo"
                placeholder="IMP number"
                value={form.impNo}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, impNo: e.target.value }))
                }
              />
            </div>
            {SINGLE_FIELDS.slice(0, 5).map(({ key, label }) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={`bl-${key}`}>{label}</Label>
                <Input
                  id={`bl-${key}`}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={form[key]}
                  onChange={(e) => setSingle(key, e.target.value)}
                />
              </div>
            ))}
            {renderRentInputs("Port Rent", "portRent")}
            {renderRentInputs("Shipping Rent", "shippingRent")}
            {SINGLE_FIELDS.slice(5).map(({ key, label }) =>
              key === "transport" ? (
                <div key={key} className="space-y-2">
                  <Label htmlFor={`bl-${key}`}>{label}</Label>
                  <Input
                    id={`bl-${key}`}
                    type="number"
                    readOnly
                    className="bg-muted"
                    value={amountText(charges.transport) || "0"}
                  />
                  <p className="text-xs text-muted-foreground">
                    Taken from the Financial Summary total.
                  </p>
                </div>
              ) : (
                <div key={key} className="space-y-2">
                  <Label htmlFor={`bl-${key}`}>{label}</Label>
                  <Input
                    id={`bl-${key}`}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={form[key]}
                    onChange={(e) => setSingle(key, e.target.value)}
                  />
                  {key === "duty" ? (
                    <Input
                      aria-label="Duty receipt number"
                      placeholder="Receipt number"
                      value={form.dutyReceiptNo}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          dutyReceiptNo: e.target.value,
                        }))
                      }
                    />
                  ) : null}
                </div>
              )
            )}
            <div className="space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label>Others</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addOther}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
              {form.others.map((row, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    placeholder="Name"
                    value={row.name}
                    onChange={(e) => setOther(index, "name", e.target.value)}
                  />
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Amount"
                    value={row.amount}
                    onChange={(e) => setOther(index, "amount", e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove other charge"
                    onClick={() => removeOther(index)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-border/70 pt-3">
            <span className="text-sm text-muted-foreground">
              Total: <span className="font-semibold text-foreground">{formatMoney(formTotal)}</span>
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="button" disabled={saving} onClick={handleSave}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default BlCharges;
