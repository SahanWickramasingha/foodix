"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCartStore } from "@/store/cart-store";
import { formatPrice } from "@/lib/format";

type Quote = { lines: {id:number; name:string; quantity:number; priceMinor:number}[]; feeMinor:number; totalMinor:number };
type Basket = { items:{id:number; quantity:number}[]; area:string };
type Submission = { key:string; basket:Basket; confirmed:Quote; phone:string; address:string };
const pendingKey = "foodix-pending-cod";

async function post<T>(path:string, body:unknown):Promise<T> {
  const csrf = await fetch("/api/v1/csrf", {cache:"no-store"});
  if (!csrf.ok) throw Error("Connection failed. Try again.");
  const {token} = await csrf.json();
  const response = await fetch("/api/v1/checkout/"+path, {method:"POST",
    headers:{"Content-Type":"application/json","X-CSRF-TOKEN":token},body:JSON.stringify(body)});
  if (response.status === 409) {
    const details = await response.json().catch(()=>({}));
    throw new OrderConflict(details.detail || "The restaurant or menu has changed. Review your order again.");
  }
  if (!response.ok) throw Error("Could not complete the request. Check your details and try again.");
  return response.json();
}
class OrderConflict extends Error {}

export default function CheckoutPage() {
  const items = useCartStore(s=>s.items);
  const [areas,setAreas] = useState<{name:string}[]>([]);
  const [area,setArea] = useState("");
  const [phone,setPhone] = useState("");
  const [address,setAddress] = useState("");
  const [quote,setQuote] = useState<Quote>();
  const [snapshot,setSnapshot] = useState("");
  const [pending,setPending] = useState<Submission>();
  const [receipt,setReceipt] = useState("");
  const [message,report] = useState("");
  const [busy,setBusy] = useState(false);
  const lock = useRef(false);
  const basket = {items:items.map(x=>({id:x.food.id,quantity:x.quantity})),area};
  const version = JSON.stringify([basket,items.map(x=>x.food.priceMinor),phone,address]);
  useEffect(()=>{
    const saved=sessionStorage.getItem(pendingKey);
    if (saved) setPending(JSON.parse(saved));
    fetch("/api/v1/checkout/areas",{cache:"no-store"}).then(async r=>{
      if (!r.ok) throw Error();
      const rows=await r.json(); setAreas(rows); setArea(rows[0]?.name ?? "");
      if (!rows.length) report("Delivery is unavailable.");
    }).catch(()=>report("Could not load delivery areas. Refresh to retry."));
  },[]);
  async function submit() {
    if (lock.current) return;
    lock.current=true; setBusy(true); report("");
    try {
      if (!pending && (!quote || snapshot!==version)) {
        setQuote(await post<Quote>("quote",basket)); setSnapshot(version); return;
      }
      const order=pending ?? {key:crypto.randomUUID(),basket,confirmed:quote!,phone,address};
      sessionStorage.setItem(pendingKey,JSON.stringify(order)); setPending(order);
      const saved=await post<{reference:string}>("orders",order);
      setReceipt(saved.reference); sessionStorage.removeItem(pendingKey); setPending(undefined);
      useCartStore.getState().clear();
    } catch(err) {
      if (err instanceof OrderConflict) {
        sessionStorage.removeItem(pendingKey); setPending(undefined); setQuote(undefined);
      }
      report(err instanceof Error ? err.message : "Please retry.");
    } finally { lock.current=false; setBusy(false); }
  }
  const visibleQuote=pending?.confirmed ?? (snapshot===version ? quote : undefined);
  return <section className="container-shell py-12"><div className="glass-panel mx-auto max-w-xl rounded-3xl p-6">
    <h1 className="text-3xl font-black">{receipt ? "Order confirmed" : "Cash on delivery"}</h1>
    {receipt ? <p className="my-4 break-all">Order reference <strong>{receipt}</strong></p> :
    pending || items.length ? <form className="mt-5 grid gap-4" onSubmit={e=>{e.preventDefault();void submit();}}>
      {!pending && <fieldset disabled={busy} className="grid gap-4">
        <label>Delivery area<select required className="block w-full text-black" value={area} onChange={e=>setArea(e.target.value)}>{areas.map(a=><option key={a.name}>{a.name}</option>)}</select></label>
        <label>Delivery address<textarea required maxLength={500} className="block w-full text-black" value={address} onChange={e=>setAddress(e.target.value)}/></label>
        <label>Contact phone<input required type="tel" minLength={7} maxLength={24} className="block w-full text-black" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
      </fieldset>}
      {visibleQuote && <div>{visibleQuote.lines.map(l=><p key={l.id}>{l.quantity} × {l.name} · {formatPrice(l.priceMinor*l.quantity)}</p>)}
        <p>Delivery fee {formatPrice(visibleQuote.feeMinor)}</p><strong>Cash due {formatPrice(visibleQuote.totalMinor)}</strong></div>}
      <button className="rounded-xl bg-orange-500 p-3 font-bold text-black" disabled={busy || (!pending && !area)}>
        {busy ? "Please wait…" : pending ? "Retry submitted order" : visibleQuote ? "Confirm COD order" : "Review total"}</button>
    </form> : <Link href="/menu">Browse menu</Link>}
    <p role="status">{message}</p>
  </div></section>;
}
