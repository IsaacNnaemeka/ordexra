import React, { useState } from "react";
import { PAYMENT_OUTCOMES, runTestPayment } from "../../services/payments";
import { readCustomerProfile, saveCustomerProfile } from "../../customer/customerHistory";

const money = (amount) => `₦${Number(amount || 0).toLocaleString("en-NG")}`;

export default function CustomerCheckout({ business, cart, locationLabel, onBack, onSubmit }) {
  const saved = readCustomerProfile();
  const [name,setName]=useState(saved.name || ""), [phone,setPhone]=useState(saved.phone || "");
  const [fulfillment,setFulfillment]=useState(business.type === "hotel" ? "Room delivery" : locationLabel?.startsWith("Table") ? "Serve at table" : "Pickup");
  const [address,setAddress]=useState(saved.address || ""), [notes,setNotes]=useState("");
  const [payment,setPayment]=useState("later"), [outcome,setOutcome]=useState("success"), [busy,setBusy]=useState(false), [notice,setNotice]=useState("");
  const needsAddress=fulfillment === "Delivery";
  const submit=async(event)=>{event.preventDefault();setBusy(true);setNotice("");try{
    saveCustomerProfile({name:name.trim(),phone:phone.trim(),address:address.trim()});
    let paymentResult={status:"unpaid",reference:null,message:"Payment due on fulfilment"};
    if(payment!=="later") paymentResult=await runTestPayment({
      outcome, businessSlug: business.slug, items: cart.items, method: payment === "card" ? "Test card" : "Test transfer",
    });
    if(paymentResult.status==="failed"){setNotice("Test payment failed. Retry, or choose pay later.");return;}
    await onSubmit({customer:{name:name.trim(),phone:phone.trim()},customerName:name.trim(),customerPhone:phone.trim(),fulfillment,address:needsAddress?address.trim():"",details:[fulfillment,needsAddress&&address.trim(),notes.trim()].filter(Boolean).join(" · "),notes:notes.trim(),paymentMethod:payment==="later"?"Pay on delivery / pickup":payment==="card"?"Test card":"Test transfer",method:payment==="later"?"Pay later":payment==="card"?"Test card":"Test transfer",paymentStatus:paymentResult.status,pay:paymentResult.status,paymentReference:paymentResult.reference});
  }catch(error){setNotice(error.message);}finally{setBusy(false);}};
  return <div className="cs-experience"><button type="button" className="cs-back-button" onClick={onBack}>← Back to order</button><header className="cs-page-heading"><p className="cs-eyebrow">Checkout</p><h1>How should we fulfil this?</h1><p>Your details are saved only on this device for faster checkout next time.</p></header><form className="cs-form" onSubmit={submit}><div className="cs-form-row"><label className="cs-field">Name<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required /></label><label className="cs-field">Phone<input type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} required /></label></div><fieldset className="cs-choice-group"><legend>Fulfilment</legend>{(business.type==="hotel"?["Room delivery","Collect downstairs"]:locationLabel?.startsWith("Table")?["Serve at table","Pickup"]:["Pickup","Delivery"]).map(option=><label key={option}><input type="radio" name="fulfillment" checked={fulfillment===option} onChange={()=>setFulfillment(option)}/><span>{option}</span></label>)}</fieldset>{needsAddress&&<label className="cs-field">Delivery address<textarea rows="3" autoComplete="street-address" value={address} onChange={e=>setAddress(e.target.value)} required /></label>}<label className="cs-field">Order notes <span>(optional)</span><textarea rows="3" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Delivery landmark, allergies, or special instructions" /></label><fieldset className="cs-choice-group"><legend>Payment</legend>{[["later","Pay on delivery / pickup"],["card","Card · TEST MODE"],["transfer","Bank transfer · TEST MODE"]].map(([value,label])=><label key={value}><input type="radio" name="payment" checked={payment===value} onChange={()=>setPayment(value)}/><span>{label}</span></label>)}</fieldset>{payment!=="later"&&<label className="cs-field">Test payment result<select value={outcome} onChange={e=>setOutcome(e.target.value)}>{PAYMENT_OUTCOMES.filter(item=>item.id!=="later").map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>}{notice&&<p className="cs-inline-alert" role="alert">{notice}</p>}<div className="cs-total"><span>Total</span><strong>{money(cart.total)}</strong></div><button className="cs-primary" disabled={busy}>{busy?"Processing…":"Confirm order"}</button></form></div>;
}
