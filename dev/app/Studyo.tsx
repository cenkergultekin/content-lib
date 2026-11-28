"use client";
// Reklam natürmortu: sıva duvar önünde video bir blok gibi durur, sert ışık uzun gölge düşürür.
import { useEffect, useRef } from "react";
import * as THREE from "three";

function sivaDokusu() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e9e2d6";
  g.fillRect(0, 0, 512, 512);
  const img = g.getImageData(0, 0, 512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 26;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(90,70,50,${Math.random() * 0.06})`;
    g.beginPath();
    g.arc(Math.random() * 512, Math.random() * 512, Math.random() * 6, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function Studyo({ src, renk }: { src: string | null; renk: string }) {
  const kap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = kap.current!;
    const w = () => el.clientWidth;
    const h = () => el.clientHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w(), h());
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const sahne = new THREE.Scene();
    sahne.background = new THREE.Color("#e9e2d6");
    const kamera = new THREE.PerspectiveCamera(30, w() / h(), 0.1, 100);
    kamera.position.set(0, 1, 19);

    const siva = sivaDokusu();
    const duvar = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: siva, roughness: 1 }));
    duvar.position.set(0, 5, -2.2);
    duvar.receiveShadow = true;
    sahne.add(duvar);
    const zemin = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ map: siva, roughness: 1, color: "#d8cfc0" }));
    zemin.rotation.x = -Math.PI / 2;
    zemin.position.y = -4.6;
    zemin.receiveShadow = true;
    sahne.add(zemin);

    // kaide: türün rengiyle düz blok
    const kaide = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.2, 3), new THREE.MeshStandardMaterial({ color: renk, roughness: 0.85 }));
    kaide.position.set(0, -4, 0);
    kaide.castShadow = kaide.receiveShadow = true;
    sahne.add(kaide);

    let video: HTMLVideoElement | null = null;
    // video yoksa yüz, türün rengi ve kemer şekliyle basılı bir afiş olur
    const afis = document.createElement("canvas");
    afis.width = 360;
    afis.height = 640;
    const g = afis.getContext("2d")!;
    g.fillStyle = renk;
    g.fillRect(0, 0, 360, 640);
    g.fillStyle = "#f4efe6";
    g.beginPath();
    g.moveTo(60, 560);
    g.lineTo(60, 260);
    g.arc(180, 260, 120, Math.PI, 0);
    g.lineTo(300, 560);
    g.fill();
    const afisDoku = new THREE.CanvasTexture(afis);
    afisDoku.colorSpace = THREE.SRGBColorSpace;
    let yuz: THREE.Material = new THREE.MeshStandardMaterial({ map: afisDoku, roughness: 0.9 });
    if (src) {
      video = document.createElement("video");
      Object.assign(video, { src, muted: true, loop: true, playsInline: true, crossOrigin: "anonymous" });
      video.play().catch(() => {});
      const vt = new THREE.VideoTexture(video);
      vt.colorSpace = THREE.SRGBColorSpace;
      yuz = new THREE.MeshBasicMaterial({ map: vt, toneMapped: false });
    }
    const kenar = new THREE.MeshStandardMaterial({ color: "#f4efe6", roughness: 0.6 });
    const blok = new THREE.Mesh(new THREE.BoxGeometry(3.6, 6.4, 0.35), [kenar, kenar, kenar, kenar, yuz, kenar]);
    blok.position.set(0, -0.2, 0);
    blok.castShadow = true;
    sahne.add(blok);

    sahne.add(new THREE.HemisphereLight("#fff6e8", "#b9ab98", 1.1));
    const gunes = new THREE.DirectionalLight("#fff1dc", 3.2);
    gunes.position.set(-9, 8, 9);
    gunes.castShadow = true;
    gunes.shadow.mapSize.set(2048, 2048);
    gunes.shadow.radius = 2;
    Object.assign(gunes.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 });
    sahne.add(gunes);

    let hedefX = 0, hedefY = 0;
    const fare = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      hedefX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      hedefY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    el.addEventListener("pointermove", fare);

    let kare = 0;
    const dongu = () => {
      kare = requestAnimationFrame(dongu);
      blok.rotation.y += (hedefX * 0.35 - blok.rotation.y) * 0.06;
      blok.rotation.x += (hedefY * 0.08 - blok.rotation.x) * 0.06;
      kamera.position.x += (hedefX * 1.2 - kamera.position.x) * 0.04;
      kamera.lookAt(0, -0.6, 0);
      renderer.render(sahne, kamera);
    };
    dongu();

    const boyut = () => {
      renderer.setSize(w(), h());
      kamera.aspect = w() / h();
      kamera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(boyut);
    ro.observe(el);

    return () => {
      cancelAnimationFrame(kare);
      ro.disconnect();
      el.removeEventListener("pointermove", fare);
      video?.pause();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [src, renk]);

  return <div ref={kap} className="studyo" />;
}
