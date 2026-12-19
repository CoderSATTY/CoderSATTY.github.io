import { useEffect, useRef, useState } from "react";
import { journey } from "./journey";

const ratingURL = "https://codeforces.com/api/user.info?handles=Satty80085";
const profile = "https://codeforces.com/profile/Satty80085";

function Reels({ value, order }) {
  return (
    <span className="reels" aria-hidden="true">
      {[...String(value)].map((char, i) => {
        if (char === "+") return <span key={i}>+</span>;
        const digits = Array.from(
          { length: 11 + Number(char) },
          (_, n) => n % 10,
        );
        return (
          <span
            className="reel"
            key={i}
            style={{
              "--delay": order * 105 + i * 110 + "ms",
              "--end": -(digits.length - 1) + "em",
            }}
          >
            <span>
              {digits.map((digit, n) => (
                <span key={n}>{digit}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export default function Metrics() {
  const grid = useRef(null);
  const [rating, setRating] = useState(1387);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setVisible(true);
        observer.disconnect();
      },
      { threshold: 0.25 },
    );
    observer.observe(grid.current);
    const timer = setTimeout(() => abort.abort(), 5000);
    fetch(ratingURL, { signal: abort.signal })
      .then((response) => response.json())
      .then((data) => {
        const peak = data.result?.[0]?.maxRating;
        if (Number.isInteger(peak) && peak > 0) setRating(peak);
      })
      .catch(() => {
        /* Keep the last verified rating if Codeforces is unavailable. */
      })
      .finally(() => clearTimeout(timer));
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      abort.abort();
    };
  }, []);
  const stats = [
    [
      journey.filter((item) => item.type === "internship").length,
      "Internships",
    ],
    [rating, "Max Codeforces rating", profile],
    ["600+", "Competitive problems solved on LeetCode, Codeforces and Deep-ML"],
    ["6+", "National-level competition appearances"],
    ["15+", "Projects built"],
    ["8+", "Certified courses"],
  ];
  return (
    <dl
      className={"metrics" + (visible ? " rolling" : "")}
      aria-label="Career highlights"
      ref={grid}
    >
      {stats.map(([value, label, url], i) => (
        <div key={label}>
          <dt>
            {url ? (
              <a href={url} target="_blank" rel="noreferrer">
                {label}
              </a>
            ) : (
              label
            )}
          </dt>
          <dd>
            <span className="srOnly">{value}</span>
            <Reels value={value} order={i} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
