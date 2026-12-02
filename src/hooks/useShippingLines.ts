import { useEffect, useMemo, useState } from "react";
import baseUrl from "@/api/baseUrl";
import { useEntitySync } from "@/hooks/useEntitySync";
import { upsertById } from "@/lib/socket";
import { asList } from "@/lib/utils";

export type ShippingLine = {
  _id: string;
  name: string;
  phone?: string;
  createdAt?: string;
  updatedAt?: string;
};

const byName = (a: ShippingLine, b: ShippingLine) =>
  String(a.name || "").localeCompare(String(b.name || ""));

/** Loads shipping lines and keeps them in sync over the socket. */
export function useShippingLines() {
  const [shippingLines, setShippingLines] = useState<ShippingLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    baseUrl
      .get("/shipping-line")
      .then((response) => {
        if (!active) return;
        setShippingLines(asList<ShippingLine>(response.data?.data).sort(byName));
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setShippingLines([]);
        setError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEntitySync("shippingline", (payload) => {
    setShippingLines((prev) => upsertById(prev, payload).sort(byName));
  });

  const nameById = useMemo(() => {
    const map = new Map<string, string>();
    shippingLines.forEach((line) => map.set(String(line._id), line.name));
    return map;
  }, [shippingLines]);

  return { shippingLines, setShippingLines, nameById, loading, error };
}

/** Shipping line id stored on BL charges (plain id or populated object). */
export function shippingLineIdOf(value: unknown) {
  if (!value) return "";
  if (typeof value === "object") {
    return String((value as { _id?: unknown })._id || "");
  }
  return String(value);
}
