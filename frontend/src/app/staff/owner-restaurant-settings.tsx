"use client";

import Image from "next/image";
import { UtensilsCrossed } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { staffApi, type OwnerRestaurant } from "@/services/staff";

export default function OwnerRestaurantSettings() {
  const [draft, setDraft] = useState<OwnerRestaurant>();
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    staffApi.restaurant().then(setDraft).catch(error => setMessage(error instanceof Error ? error.message : "Could not load settings."));
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || saving) return;
    setSaving(true); setMessage("");
    try {
      await staffApi.saveRestaurant(draft);
      setDraft(await staffApi.restaurant());
      setMessage("Restaurant settings saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Save failed.");
    } finally { setSaving(false); }
  }

  if (!draft) return <section className="staff-panel" id="restaurant-settings"><h2>Restaurant settings</h2><p role="status">{message || "Loading settings…"}</p></section>;

  const preview = draft.logo.startsWith("/images/") || draft.logo.startsWith("https://");
  return <form className="staff-panel" id="restaurant-settings" onSubmit={save}>
    <h2>Restaurant settings</h2>
    <h3>Identity and branding</h3>
    <label>Restaurant name<input required maxLength={200} value={draft.name} onChange={e => setDraft({...draft,name:e.target.value})}/></label>
    <label>Logo URL or local image path<input maxLength={500} placeholder="/images/brands/logo.svg or https://…" value={draft.logo}
      onChange={e => setDraft({...draft,logo:e.target.value})}/></label>
    <div aria-label="Logo preview" className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-white/20">
      {preview ? <Image src={draft.logo} alt="Current restaurant logo" width={56} height={56} unoptimized className="h-full w-full object-contain" />
        : <UtensilsCrossed size={26} aria-hidden="true" />}
    </div>
    <label>Primary color<input type="color" value={draft.primaryColor} onChange={e => setDraft({...draft,primaryColor:e.target.value})}/></label>
    <label>Secondary color<input type="color" value={draft.secondaryColor} onChange={e => setDraft({...draft,secondaryColor:e.target.value})}/></label>
    <p className="text-sm text-zinc-400">Choose a bright primary color for dark text and a dark secondary color for white text.</p>
    <label>Contact information<input maxLength={200} value={draft.contact} onChange={e => setDraft({...draft,contact:e.target.value})}/></label>
    <label>Restaurant address<textarea maxLength={500} value={draft.address} onChange={e => setDraft({...draft,address:e.target.value})}/></label>
    <h3>Ordering and delivery</h3>
    <label>Daily opening hours (Colombo time, HH:mm-HH:mm, blank for closed)<input placeholder="09:00-21:00" value={draft.openingHours}
      onChange={e => setDraft({...draft,openingHours:e.target.value})}/></label>
    <label>Minimum delivery subtotal (LKR)<input required type="number" min="0" max="21474836.47" step="0.01" value={draft.minimumMinor/100}
      onChange={e => setDraft({...draft,minimumMinor:Math.round(Number(e.target.value)*100)})}/></label>
    <h3>Delivery areas and fees</h3>
    {draft.deliveryAreas.map((area,index) => <fieldset key={index}>
      <label>Area name<input required maxLength={100} value={area.name} onChange={e => setDraft({...draft,
        deliveryAreas:draft.deliveryAreas.map((a,i) => i===index ? {...a,name:e.target.value} : a)})}/></label>
      <label>Fee (LKR)<input required type="number" min="0" max="21474836.47" step="0.01" value={area.feeMinor/100}
        onChange={e => setDraft({...draft,deliveryAreas:draft.deliveryAreas.map((a,i) => i===index ? {...a,feeMinor:Math.round(Number(e.target.value)*100)} : a)})}/></label>
      <button type="button" onClick={() => setDraft({...draft,deliveryAreas:draft.deliveryAreas.filter((_,i) => i!==index)})}>Remove area</button>
    </fieldset>)}
    <button type="button" onClick={() => setDraft({...draft,deliveryAreas:[...draft.deliveryAreas,{name:"",feeMinor:0}]})}>Add area</button>
    <h3>Pickup</h3>
    <label><input type="checkbox" checked={draft.pickupEnabled} onChange={e => setDraft({...draft,pickupEnabled:e.target.checked})}/> Enable pickup</label>
    <label>Pickup address<input required={draft.pickupEnabled} maxLength={500} value={draft.pickupAddress}
      onChange={e => setDraft({...draft,pickupAddress:e.target.value})}/></label>
    <label>Preparation time (minutes)<input required type="number" min={draft.pickupEnabled ? 1 : 0} max="1440" value={draft.prepMinutes}
      onChange={e => setDraft({...draft,prepMinutes:Number(e.target.value)})}/></label>
    <button disabled={saving}>{saving ? "Saving…" : "Save restaurant settings"}</button>
    <p role="status">{message}</p>
  </form>;
}
