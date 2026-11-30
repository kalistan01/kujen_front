import { useEffect, useRef, useState } from "react";
import baseUrl from "@/api/baseUrl";
import { useSocket } from "@/context/SocketProvider";
import { asList } from "@/lib/utils";

const PENDING_STATUSES = new Set(["pending", "approved"]);

/**
 * Live count of OT receipts shown on the OT Paid "Pending" tab
 * (status pending or approved). Refetches whenever any assignment
 * changes over the socket, including the current user's own changes.
 */
export function useOtPendingCount(enabled: boolean) {
  const socket = useSocket();
  const [count, setCount] = useState(0);
  const timerRef = useRef<number | undefined>(undefined);
  const requestRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setCount(0);
      return;
    }

    const load = () => {
      const requestId = ++requestRef.current;
      baseUrl
        .get("/assignlorry/ot-receipts")
        .then((response) => {
          if (requestId !== requestRef.current) return;
          const rows = asList<{ status?: string }>(response.data?.data);
          setCount(
            rows.filter((row) => PENDING_STATUSES.has(row?.status || "pending"))
              .length
          );
        })
        .catch(() => {
          /* keep the last known count */
        });
    };

    const scheduleLoad = () => {
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(load, 400);
    };

    load();

    const handler = (payload: { module?: string }) => {
      if (payload?.module === "assignment") scheduleLoad();
    };
    socket?.on("data:changed", handler);
    socket?.on("connect", scheduleLoad);

    return () => {
      window.clearTimeout(timerRef.current);
      socket?.off("data:changed", handler);
      socket?.off("connect", scheduleLoad);
    };
  }, [enabled, socket]);

  return count;
}
