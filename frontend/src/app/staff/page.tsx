"use client";

import { useEffect, useState } from "react";
import { Order, Staff, staffApi, nextStatus } from "@/services/staff";
import { formatPrice } from "@/lib/format";
import OwnerControls from "./owner-controls";
import "./staff.css";

export default function StaffPage() {
  const [staff, setStaff] = useState<Staff>();
  const [orders, setOrders] = useState<Order[]>();
  const [message, report] = useState("");
  const [saving, setSaving] = useState(false);
  async function refresh() {
    try { setOrders(await staffApi.orders()); report(""); }
    catch (err) { report(err instanceof Error ? err.message : "Could not load orders."); }
  }
  useEffect(() => {
    staffApi.me().then(setStaff).catch(err => report(err.message));
  }, []);
  useEffect(() => {
    if (!staff) return;
    const initial = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 15000);
    return () => { clearTimeout(initial); clearInterval(timer); };
  }, [staff]);
  async function advance(order: Order) {
    setSaving(true);
    try { await staffApi.advance(order); await refresh(); }
    catch (err) { report(err instanceof Error ? err.message : "Could not update order."); }
    finally { setSaving(false); }
  }
  if (!staff) return <p className="staff container-shell" role="status">{message || "Loading restaurant workspace…"}</p>;
  const kitchen = staff.role === "KITCHEN";
  return <section className="staff container-shell">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><p>{staff.restaurantId}</p><h1>{kitchen ? "Kitchen queue" : "Owner workspace"}</h1></div>
      <button onClick={() => staffApi.logout().then(() => window.location.replace("/login")).catch(err => report(err.message))}>Sign out</button>
    </header>
    <section className="staff-panel">
      <div className="flex items-center justify-between"><h2>Orders</h2><button onClick={refresh}>Refresh</button></div>
      {!orders && !message && <p>Loading orders…</p>}
      {orders?.length === 0 && !message && <p>No orders.</p>}
      {orders?.map(order => <article className="staff-order" key={order.id}>
        <div><strong>{order.reference}</strong><p>{order.items}</p><p>{formatPrice(order.totalMinor)}</p>
          {order.address && <><p>{order.address}, {order.area}</p><p>{order.phone}</p><p>Cash {order.cashStatus.toLowerCase()}</p></>}
          {!kitchen && order.address && order.cashStatus==="UNCOLLECTED" && <button onClick={()=>staffApi.collectCash(order.id).then(refresh).catch(err=>report(err.message))}>Record cash collected</button>}
        </div>
        <div><p>{order.status}</p>{kitchen && order.status !== "COMPLETED" && <button disabled={saving} onClick={() => advance(order)}>
          Mark {nextStatus[order.status].replaceAll("_", " ").toLowerCase()}
        </button>}</div>
      </article>)}
      <p role="status">{message}</p>
    </section>
    {!kitchen && <><nav aria-label="Owner sections" className="flex flex-wrap gap-4 py-2 text-sm font-bold">
      <a href="#menu-management" className="text-orange-400 underline">Menu management</a>
      <a href="#restaurant-settings" className="text-orange-400 underline">Restaurant settings</a>
    </nav><OwnerControls/></>}
  </section>;
}
