"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

type Status = "idle" | "running" | "stopped";

const H = 24; // หลอดไฟแถวบน/ล่าง
const V = 12; // หลอดไฟด้านซ้าย/ขวา (ไม่รวมมุม)
const DIGIT_COLOR = "#ff1a1a"; // สีแดง

// ตัวเลขแบบดิจิทัล 7 ส่วน
const SEG_SHAPES = [
  "9,2 51,2 43,12 17,12", // a บน
  "53,4 53,47 48,51 43,45 43,14", // b ขวาบน
  "53,53 53,96 43,86 43,55 48,49", // c ขวาล่าง
  "17,88 43,88 51,98 9,98", // d ล่าง
  "7,53 12,49 17,55 17,86 7,96", // e ซ้ายล่าง
  "7,4 17,14 17,45 12,51 7,47", // f ซ้ายบน
  "14,50 19,45 41,45 46,50 41,55 19,55", // g กลาง
];
const SEG_ON = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];

function format(ms: number) {
  const total = Math.floor(ms);
  const s = Math.floor(total / 1000);
  const c = Math.floor((total % 1000) / 10);
  return { sec: String(s).padStart(2, "0"), milli: String(c).padStart(2, "0") };
}

function SegDigit({ ch }: { ch: string }) {
  return (
    <svg
      viewBox="0 0 58 100"
      aria-hidden
      className="seg flex-none"
      style={{ width: "var(--d)", height: "calc(var(--d) * 100 / 58)" }}
    >
      <g transform="skewX(-5) translate(4 0)">
        {SEG_SHAPES.map((p, k) => (
          <polygon
            key={k}
            points={p}
            fill={DIGIT_COLOR}
            opacity={SEG_ON[Number(ch)]?.includes("abcdefg"[k]) ? 1 : 0.08}
          />
        ))}
      </g>
    </svg>
  );
}

function SegColon() {
  return (
    <svg
      viewBox="0 0 20 100"
      aria-hidden
      className="seg flex-none"
      style={{ width: "calc(var(--d) * 0.3)", height: "calc(var(--d) * 100 / 58)" }}
    >
      <circle cx="10" cy="32" r="7" fill={DIGIT_COLOR} />
      <circle cx="10" cy="68" r="7" fill={DIGIT_COLOR} />
    </svg>
  );
}

function Bulb({ i }: { i: number }) {
  return <span className="bulb" style={{ ["--p" as string]: i % 3 } as CSSProperties} />;
}

export default function Home() {
  const [status, setStatus] = useState<Status>("idle");
  const [ms, setMs] = useState(0);
  const statusRef = useRef<Status>("idle");
  const startRef = useRef(0);

  // idle -> running -> stopped -> (reset) idle -> running ...
  const toggle = useCallback(() => {
    if (statusRef.current === "idle") {
      startRef.current = performance.now();
      setMs(0);
      statusRef.current = "running";
      setStatus("running");
    } else if (statusRef.current === "running") {
      setMs(performance.now() - startRef.current);
      statusRef.current = "stopped";
      setStatus("stopped");
    } else {
      setMs(0);
      statusRef.current = "idle";
      setStatus("idle");
    }
  }, []);

  useEffect(() => {
    if (status !== "running") return;
    let raf = 0;
    const loop = () => {
      setMs(performance.now() - startRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [status]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter" || e.code === "NumpadEnter") {
        e.preventDefault();
        if (!e.repeat) toggle();
      } else if (e.code === "KeyF") {
        if (e.repeat) return;
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        } else {
          void document.documentElement.requestFullscreen().catch(() => {});
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  const top = Array.from({ length: H }, (_, t) => t);
  const right = Array.from({ length: V }, (_, r) => H + r);
  const bottom = Array.from({ length: H }, (_, b) => H + V + (H - 1 - b));
  const left = Array.from({ length: V }, (_, l) => 2 * H + V + (V - 1 - l));

  const { sec, milli } = format(ms);
  const count = sec.length + milli.length;
  const d = `min(${(94 / (count * 1.02 + 0.3)).toFixed(2)}vw, 46vh)`;

  return (
    <main
      onClick={toggle}
      className={`frame-${status} relative h-screen w-screen cursor-pointer select-none overflow-hidden bg-black`}
      style={
        {
          "--b": "clamp(10px, 1.8vmin, 24px)",
          "--g": "0.6vmin",
          "--d": d,
        } as CSSProperties
      }
    >
      {/* กรอบสีน้ำตาลทอง */}
      <div aria-hidden className="frame-rail" />
      <div aria-hidden className="frame-line" />

      {/* กรอบไฟชนขอบจอ */}
      <div className="absolute flex justify-between" style={{ top: "var(--g)", left: "var(--g)", right: "var(--g)" }}>
        {top.map((i) => (
          <Bulb key={i} i={i} />
        ))}
      </div>
      <div className="absolute flex justify-between" style={{ bottom: "var(--g)", left: "var(--g)", right: "var(--g)" }}>
        {bottom.map((i) => (
          <Bulb key={i} i={i} />
        ))}
      </div>
      <div
        className="absolute flex flex-col justify-between"
        style={{ right: "var(--g)", top: "calc(var(--g) + var(--b) * 2)", bottom: "calc(var(--g) + var(--b) * 2)" }}
      >
        {right.map((i) => (
          <Bulb key={i} i={i} />
        ))}
      </div>
      <div
        className="absolute flex flex-col justify-between"
        style={{ left: "var(--g)", top: "calc(var(--g) + var(--b) * 2)", bottom: "calc(var(--g) + var(--b) * 2)" }}
      >
        {left.map((i) => (
          <Bulb key={i} i={i} />
        ))}
      </div>

      {/* ตัวเลข */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div role="timer" aria-live="off" className="flex items-center justify-center" style={{ gap: "calc(var(--d) * 0.02)" }}>
          <span className="sr-only">
            {sec}:{milli}
          </span>
          {sec.split("").map((c, i) => (
            <SegDigit key={`s${i}`} ch={c} />
          ))}
          <SegColon />
          {milli.split("").map((c, i) => (
            <SegDigit key={`m${i}`} ch={c} />
          ))}
        </div>
      </div>
    </main>
  );
}