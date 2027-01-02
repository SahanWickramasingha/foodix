"use client";

import {useEffect,useState} from "react";
import {apiRequest} from "@/services/api";
import {useLiveFoods} from "@/components/menu/live-catalog";

type Details = {contact:string|null; address:string; hours:string};
export default function RestaurantDetails(){
  const {slug,restaurant}=useLiveFoods();
  const [details,setDetails]=useState<Details>();
  const [message,setMessage]=useState("Loading restaurant details…");
  useEffect(()=>{
    apiRequest<Details>(slug ? `/v1/restaurants/${encodeURIComponent(slug)}/checkout/restaurant` : "/v1/checkout/restaurant").then(setDetails)
      .catch(()=>setMessage("Restaurant details are temporarily unavailable."));
  },[slug]);
  if (!details) return <p role="status">{message}</p>;
  return <div className="grid gap-2">
    <p>{restaurant?.contact || details.contact || "Contact details pending"}</p>
    <p>{restaurant?.address || details.address || "Restaurant address pending"}</p>
    <p>{details.hours === "00:00-00:00" ? "Open 24 hours" : details.hours || "Closed"} · Colombo time</p>
  </div>;
}
