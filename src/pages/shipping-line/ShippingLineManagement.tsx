import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Edit, Loader2, Plus, Search, Ship } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/apiError";
import { can, P } from "@/lib/permissions";
import baseUrl from "@/api/baseUrl";
import { useShippingLines, type ShippingLine } from "@/hooks/useShippingLines";

type FormErrors = { name?: string; phone?: string; form?: string };

export const ShippingLineManagement = () => {
  const { toast } = useToast();
  const { shippingLines, setShippingLines, loading, error } = useShippingLines();
  const [query, setQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ShippingLine | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const canManage = can(P.ASSIGNMENTS_EDIT);

  useEffect(() => {
    if (!error) return;
    toast({
      title: "Unable to load shipping lines",
      description: getApiErrorMessage(
        error,
        "Could not load shipping lines. Please try again."
      ),
      variant: "destructive",
    });
  }, [error, toast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return shippingLines;
    return shippingLines.filter((item) =>
      [item.name, item.phone]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [shippingLines, query]);

  const openDialog = (line: ShippingLine | null) => {
    setEditing(line);
    setName(line?.name || "");
    setPhone(line?.phone || "");
    setErrors({});
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    const nextName = name.trim();
    const nextPhone = phone.trim();
    const next: FormErrors = {};
    if (!nextName) next.name = "Name is required.";
    else if (nextName.length > 120) {
      next.name = "Name cannot be longer than 120 characters.";
    } else if (
      shippingLines.some(
        (item) =>
          item._id !== editing?._id &&
          item.name?.trim().toLowerCase() === nextName.toLowerCase()
      )
    ) {
      next.name = `A shipping line named "${nextName}" already exists.`;
    }
    if (nextPhone.length > 40) {
      next.phone = "Phone number cannot be longer than 40 characters.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const payload = { name: nextName, phone: nextPhone };
      if (editing) {
        const response = await baseUrl.put(
          `/shipping-line/${editing._id}`,
          payload
        );
        const updated = response.data.data as ShippingLine;
        setShippingLines((prev) =>
          prev.map((item) =>
            item._id === editing._id ? { ...item, ...updated } : item
          )
        );
        toast({ title: "Success", description: "Shipping line updated." });
      } else {
        const response = await baseUrl.post("/shipping-line", payload);
        const created = response.data.data as ShippingLine;
        setShippingLines((prev) =>
          [...prev, created].sort((a, b) =>
            String(a.name || "").localeCompare(String(b.name || ""))
          )
        );
        toast({ title: "Success", description: "Shipping line added." });
      }
      setIsDialogOpen(false);
    } catch (err: unknown) {
      const message = getApiErrorMessage(
        err,
        editing
          ? "Could not update the shipping line. Please try again."
          : "Could not create the shipping line. Please try again."
      );
      setErrors(/phone/i.test(message) ? { phone: message } : /name/i.test(message) ? { name: message } : { form: message });
      toast({
        title: editing ? "Update failed" : "Create failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shipping Lines"
        description="Keep shipping line names and phone numbers for BL charges."
      >
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shipping lines..."
            className="h-10 pl-9"
          />
        </div>
        {canManage ? (
          <Button
            onClick={() => openDialog(null)}
            className="gap-2 bg-[hsl(var(--brand-navy))] text-white hover:bg-[hsl(var(--brand-navy-muted))]"
          >
            <Plus className="h-4 w-4" />
            Add Shipping Line
          </Button>
        ) : null}
      </PageHeader>

      <Dialog
        open={isDialogOpen}
        onOpenChange={(open) => !saving && setIsDialogOpen(open)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Shipping Line" : "Add Shipping Line"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {errors.form ? (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {errors.form}
              </p>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="shipping-line-name">
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="shipping-line-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors({});
                }}
                placeholder="Enter shipping line name"
                className={errors.name ? "border-destructive" : ""}
              />
              {errors.name ? (
                <p className="text-xs font-medium text-destructive">{errors.name}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shipping-line-phone">
                Phone number{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id="shipping-line-phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setErrors({});
                }}
                placeholder="Enter phone number"
                className={errors.phone ? "border-destructive" : ""}
              />
              {errors.phone ? (
                <p className="text-xs font-medium text-destructive">{errors.phone}</p>
              ) : null}
            </div>
            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                variant="outline"
                disabled={saving}
                onClick={() => setIsDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="bg-[hsl(var(--brand-navy))] text-white hover:bg-[hsl(var(--brand-navy-muted))]"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {editing ? "Update" : "Create"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border/70 bg-muted/30 py-4">
          <CardTitle className="flex items-center justify-between text-base font-semibold">
            <span>Shipping Lines</span>
            <Badge variant="secondary">{filtered.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 px-4 py-6">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <Ship className="mb-3 h-10 w-10 text-muted-foreground/50" />
              <p className="font-medium">No shipping lines found</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add a shipping line with a name and an optional phone number.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/20 hover:bg-muted/20">
                  <TableHead>Name</TableHead>
                  <TableHead>Phone number</TableHead>
                  {canManage ? (
                    <TableHead className="text-right">Actions</TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item._id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600">
                          <Ship className="h-4 w-4" />
                        </span>
                        <span className="font-semibold">{item.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{item.phone || "—"}</TableCell>
                    {canManage ? (
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openDialog(item)}
                        >
                          <Edit className="h-4 w-4" />
                          Edit
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
