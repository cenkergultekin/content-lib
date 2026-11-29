"use client";
import { useEffect, useRef, useState } from "react";
import { ANIMAL_NAMES, api, mascotPic, type Brand, type Options } from "../lib";
import { MascotArt, Shell, useToast } from "../ui";

async function uploadImage(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image(); image.src = url; await image.decode();
    const scale = Math.min(1, 512 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.width * scale)); canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Could not prepare this image.");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally { URL.revokeObjectURL(url); }
}

export default function MascotPage() {
  const [brand, setBrand] = useState<Brand | null>(null), [options, setOptions] = useState<Options | null>(null);
  const [choice, setChoice] = useState<string | null>(null), [mode, setMode] = useState<"pick" | "upload">("pick"), [busy, setBusy] = useState(false);
  const [toast, say] = useToast();
  const uploadRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    api<{ brand: Brand }>("/brand").then(({ brand: b }) => { setBrand(b); setChoice(b.mascot.kind === "animal" ? b.mascot.animal : null); setMode(b.mascot.kind === "own" ? "upload" : "pick"); }).catch((e) => say((e as Error).message));
    api<Options>("/options").then(setOptions).catch((e) => say((e as Error).message));
  }, []);
  async function create() {
    if (!choice || busy) return;
    setBusy(true);
    try { const r = await api<{ brand: Brand }>("/mascot/create", { animal: choice }); setBrand(r.brand); say("Character ready"); }
    catch (e) { say((e as Error).message); } finally { setBusy(false); }
  }
  async function upload(file?: File) {
    if (!file || busy) return;
    setBusy(true);
    try { const r = await api<{ brand: Brand }>("/mascot/upload", { image: await uploadImage(file) }); setBrand(r.brand); setChoice(null); say("Character ready"); }
    catch (e) { say((e as Error).message); } finally { setBusy(false); }
  }
  // Approving the picture quietly turns it into the character asset the videos use.
  async function approve() {
    if (busy) return;
    setBusy(true);
    try { const r = await api<{ brand: Brand }>("/mascot/approve", {}); setBrand(r.brand); say("Character approved"); }
    catch (e) { say((e as Error).message); } finally { setBusy(false); }
  }
  async function toggleUse(on: boolean) {
    if (!brand) return;
    const next = { ...brand, styles: { ...brand.styles, mascot: on } };
    setBrand(next);
    try { const r = await api<{ brand: Brand }>("/brand", next); setBrand(r.brand); } catch (e) { setBrand(brand); say((e as Error).message); }
  }
  const pic = brand ? mascotPic(brand) : null;
  const approved = Boolean(brand?.mascot.image?.sheet);
  // One button: create a picture for the chosen animal, then the same button makes it the brand's character.
  const shownIsChoice = Boolean(pic && brand?.mascot.kind === "animal" && brand.mascot.animal === choice);
  const ownPending = Boolean(pic && brand?.mascot.kind === "own" && !approved);
  const label = brand?.mascot.kind === "animal" ? ANIMAL_NAMES[brand.mascot.animal] ?? brand.mascot.animal : "Your character";
  return <Shell title="Mascot">{() => !brand || !options ? <span className="spin dark" /> : <div className="mascot-manager">
    <div className="mascot-controls">
      <div className="seg mascot-tabs"><button type="button" className={mode === "pick" ? "on" : ""} aria-pressed={mode === "pick"} onClick={() => setMode("pick")}>Choose</button><button type="button" className={mode === "upload" ? "on" : ""} aria-pressed={mode === "upload"} onClick={() => setMode("upload")}>Upload</button></div>
      {mode === "pick" ? <><div className="mascot-choices">{options.animals.map((a) => <button key={a} type="button" className={"mascot-choice" + (choice === a ? " on" : "")} aria-pressed={choice === a} disabled={busy} onClick={() => setChoice(a)}><MascotArt className="pic" kind="animal" animal={a} colors={brand.colors} /><span>{ANIMAL_NAMES[a]?.split(" the ")[1] ?? a}</span></button>)}</div>
        <button type="button" className="btn heat mascot-action" disabled={!choice || busy || (shownIsChoice && approved)} onClick={shownIsChoice && !approved ? approve : create}>{busy ? <span className="spin" /> : shownIsChoice ? (approved ? "In use" : "Use this character") : "Create character"}</button></>
      : <div className="mascot-upload">{ownPending ? <button type="button" className="btn heat" disabled={busy} onClick={approve}>{busy ? <span className="spin" /> : "Use this character"}</button> : null}
        <button type="button" className={"btn " + (ownPending ? "ghost" : "heat")} disabled={busy} onClick={() => uploadRef.current?.click()}>{busy && !ownPending ? <span className="spin" /> : ownPending ? "Upload another" : "Upload character"}</button><input ref={uploadRef} type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={busy} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} /><p className="note">PNG, JPG or WebP</p></div>}
    </div>
    <div className="mascot-current"><h2>{approved ? "Current character" : "Preview"}</h2>{pic ? <><img src={pic} alt={label} /><strong>{label}</strong>{approved && <span className="mascot-ok">In use</span>}</> : <span className="note">No character yet.</span>}
      <label className="mascot-use"><input type="checkbox" checked={Boolean(brand.styles.mascot)} onChange={(e) => toggleUse(e.target.checked)} />Use the mascot in drama and animal stories</label></div>
    {toast}
  </div>}</Shell>;
}
