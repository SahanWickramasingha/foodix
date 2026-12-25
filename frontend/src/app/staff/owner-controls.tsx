"use client";

import { FormEvent, useEffect, useState } from "react";
import { staffApi, Settings } from "@/services/staff";
import type { FoodItem } from "@/types/food";

export default function OwnerControls() {
  const [dishes, setDishes] = useState<FoodItem[]>([]);
  const [selected, select] = useState(0);
  const [settings, setSettings] = useState<Settings>();
  const [message, report] = useState("");
  const [busy, setBusy] = useState(false);
  const dish = dishes.find(item => item.id === selected);
  useEffect(() => {
    Promise.all([staffApi.dishes(), staffApi.settings()]).then(([rows, current]) => {
      setDishes(rows); select(rows[0]?.id ?? 0); setSettings(current);
    }).catch(err => report(err.message));
  }, []);

  async function save(action: () => Promise<void>, success: string) {
    setBusy(true); report("");
    try { await action(); report(success); }
    catch (err) { report(err instanceof Error ? err.message : "Save failed."); }
    finally { setBusy(false); }
  }

  function saveDish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dish) return;
    const form = new FormData(event.currentTarget);
    const priceMinor = Math.round(Number(form.get("price")) * 100);
    const available = form.has("available");
    const name = String(form.get("name")).trim();
    const category = String(form.get("category")).trim();
    void save(async () => {
      await staffApi.saveDish(dish.id, priceMinor, available, name, category);
      setDishes(rows => rows.map(row => row.id === dish.id ? { ...row, priceMinor, available, name, category } : row));
    }, "Dish saved.");
  }

  return <>
    <section className="staff-panel">
      <h2>Menu management</h2>
      <label>Dish<select value={selected} onChange={e => select(Number(e.target.value))}>
        {dishes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      {dish && <form key={dish.id} onSubmit={saveDish}>
        <label>Dish name<input name="name" required maxLength={200} defaultValue={dish.name}/></label>
        <label>Category<input name="category" required maxLength={100} defaultValue={dish.category}/></label>
        <label>Price (LKR)<input required type="number" min="0" max="21474836.47" step="0.01" name="price" defaultValue={dish.priceMinor / 100}/></label>
        <label><input type="checkbox" name="available" defaultChecked={dish.available}/> Available</label>
        <button disabled={busy}>Save dish</button>
      </form>}
      {dish && <details><summary>Add a dish</summary><form onSubmit={e=>{
        e.preventDefault(); const data=new FormData(e.currentTarget);
        void save(async()=>{
          await staffApi.addDish(String(data.get("name")),String(data.get("category")),Math.round(Number(data.get("price"))*100),Number(data.get("image")));
          const rows=await staffApi.dishes(); setDishes(rows); select(rows[rows.length-1].id);
        },"Dish added as sold out. Review it before enabling availability.");
      }}>
        <label>New dish name<input name="name" required maxLength={200}/></label>
        <label>Category<input name="category" required maxLength={100}/></label>
        <label>Price (LKR)<input name="price" type="number" min="0" max="21474836.47" step="0.01" required/></label>
        <label>Use local photo from<select name="image">{dishes.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <button disabled={busy}>Create dish</button>
      </form></details>}
      {dish && <details><summary>Rename a category</summary><form onSubmit={e=>{
        e.preventDefault(); const data=new FormData(e.currentTarget);
        void save(async()=>{
          await staffApi.renameCategory(String(data.get("previous")),String(data.get("name")));
          setDishes(await staffApi.dishes());
        },"Category updated.");
      }}>
        <label>Current category<select name="previous">{Array.from(new Set(dishes.map(d=>d.category))).map(c=><option key={c}>{c}</option>)}</select></label>
        <label>New category name<input required maxLength={100} name="name"/></label><button disabled={busy}>Rename category</button>
      </form></details>}
    </section>
    {settings && <form className="staff-panel" onSubmit={e => {
      e.preventDefault(); void save(() => staffApi.saveSettings(settings), "Restaurant settings saved.");
    }}>
      <h2>Restaurant settings</h2>
      <label>Daily opening hours (Colombo time, HH:mm-HH:mm, blank for closed)<input placeholder="09:00-21:00" value={settings.openingHours} onChange={e => setSettings({...settings, openingHours: e.target.value})}/></label>
      <label>Restaurant contact<input maxLength={200} value={settings.contact ?? ""} onChange={e => setSettings({...settings, contact:e.target.value})}/></label>
      <label>Minimum delivery subtotal (LKR)<input required type="number" min="0" max="21474836.47" step="0.01" defaultValue={(settings.minimumMinor ?? 0)/100} onChange={e => setSettings({...settings, minimumMinor:Math.round(Number(e.target.value)*100)})}/></label>
      <label><input type="checkbox" checked={settings.pickupEnabled} onChange={e => setSettings({...settings, pickupEnabled: e.target.checked})}/> Enable pickup</label>
      <label>Pickup address<input required={settings.pickupEnabled} maxLength={500} value={settings.pickupAddress} onChange={e => setSettings({...settings, pickupAddress: e.target.value})}/></label>
      <label>Preparation time (minutes)<input type="number" min={settings.pickupEnabled ? 1 : 0} max="1440" required value={settings.prepMinutes} onChange={e => setSettings({...settings, prepMinutes: Number(e.target.value)})}/></label>
      <h3>Delivery areas and fees</h3>
      {settings.deliveryAreas.map((area, index) => <fieldset key={index}>
        <label>Area name<input required maxLength={100} value={area.name} onChange={e => setSettings({...settings,
          deliveryAreas: settings.deliveryAreas.map((a,i) => i === index ? {...a, name:e.target.value} : a)})}/></label>
        <label>Fee (LKR)<input required type="number" min="0" max="21474836.47" step="0.01" defaultValue={area.feeMinor / 100}
          key={settings.deliveryAreas.length + "-" + index} onChange={e => setSettings({...settings,
            deliveryAreas: settings.deliveryAreas.map((a,i) => i === index ? {...a, feeMinor:Math.round(Number(e.target.value)*100)} : a)})}/></label>
        <button type="button" onClick={() => setSettings({...settings, deliveryAreas: settings.deliveryAreas.filter((_,i) => i !== index)})}>Remove area</button>
      </fieldset>)}
      <button type="button" onClick={() => setSettings({...settings, deliveryAreas:[...settings.deliveryAreas,{name:"",feeMinor:0}]})}>Add area</button>
      <button disabled={busy}>Save settings</button>
    </form>}
    <p role="status">{message}</p>
  </>;
}
