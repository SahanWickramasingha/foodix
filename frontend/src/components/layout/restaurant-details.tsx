"use client";

import {useEffect,useState} from "react";
import {apiRequest} from "@/services/api";

type Details = {contact:string|null; address:string; hours:string};
export default function RestaurantDetails(){
  const [details,setDetails]=useState<Details>();
  const [message,setMessage]=useState("Loading restaurant details…");
  useEffect(()=>{
    apiRequest<Details>("/v1/checkout/restaurant").then(setDetails)
      .catch(()=>setMessage("Restaurant details are temporarily unavailable."));
  },[]);
  if (!details) return <p role="status">{message}</p>;
  return <div className="grid gap-2">
    <p>{details.contact || "Contact details pending"}</p>
    <p>{details.address || "Restaurant address pending"}</p>
    <p>{details.hours === "00:00-00:00" ? "Open 24 hours" : details.hours || "Closed"} · Colombo time</p>
  </div>;
}
