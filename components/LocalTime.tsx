"use client";

import { useEffect, useState } from "react";
import { Globe } from "./Marks";

const singapore = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Singapore",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export default function LocalTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(singapore.format(new Date()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <p className="local-time">
      <Globe /> Singapore <span aria-hidden="true">/</span>
      <time>{time || "UTC+8"}</time>
    </p>
  );
}
