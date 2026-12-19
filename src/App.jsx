import { memo, useEffect, useState } from "react";
import {
  FiArrowDown,
  FiArrowUp,
  FiArrowUpRight,
  FiGithub,
  FiLinkedin,
} from "react-icons/fi";
import { SiLeetcode, SiCodeforces } from "react-icons/si";
import Metrics from "./Metrics";
import { journey } from "./journey";
import { Moon, FlightPath } from "./Space";
import "./App.css";

const assets = import.meta.glob(
  ["/imgs/*/*", "/src/assets/milestones/*", "!/src/assets/milestones/*.md"],
  {
    eager: true,
    import: "default",
    query: "?url&no-inline",
  },
);
const mediaPaths = Object.keys(assets)
  .filter((path) => /\.(jpe?g|png|webp|avif|gif|svg|mp4|webm)$/i.test(path))
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
const positions = [
  0, 1, 0.55, 0, 1, 0.71, 0, 0.48, 1, 0, 0.31, 1, 0.64, 0, 0.82, 0.36,
];

function Description({ text, links }) {
  return (
    <p>
      {text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(\d+\))/g).map((part, i) => {
        if (part.startsWith("**"))
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        const link = part.match(/^\[(.+)\]\((\d+)\)$/);
        return link ? (
          <a key={i} href={links[link[2]]} target="_blank" rel="noreferrer">
            {link[1]}
          </a>
        ) : (
          part
        );
      })}
    </p>
  );
}

function PostPreview({ item }) {
  const { post } = item;
  const [full, setFull] = useState(false);
  const id = "linkedin-" + item.id;
  return (
    <div className="media postPreview">
      <div className="postControls">
        <button
          type="button"
          aria-expanded={full}
          aria-controls={id}
          onClick={() => setFull(!full)}
        >
          {full ? "Hide text" : "Show text"}
        </button>
      </div>
      <iframe
        id={id}
        src={`https://www.linkedin.com/embed/feed/update/urn:li:${post.urn}${full ? "" : "?collapsed=1"}`}
        title={item.title + " — LinkedIn post"}
        loading="lazy"
        allowFullScreen
      />
    </div>
  );
}

function Media({ item }) {
  if (item.post) return <PostPreview item={item} />;
  const files = mediaPaths
    .filter(
      (path) =>
        path.startsWith("/imgs/" + item.folder + "/") ||
        (path.startsWith("/src/assets/milestones/") &&
          path
            .split("/")
            .pop()
            .replace(/(?:-[123])?\.[^.]+$/, "") === item.id),
    )
    .slice(0, 3);
  if (item.postRef) {
    const image = assets[files[0]];
    return (
      <div className="media referencedMedia">
        {item.id === "stockhunt" ? (
          <div
            className="certificate"
            tabIndex={0}
            role="region"
            aria-label="Scroll to read the StockHunt certificate"
          >
            <img
              src={image}
              alt={item.alts[0]}
              width="1301"
              height="976"
              loading="lazy"
              decoding="async"
            />
          </div>
        ) : (
          <a
            className="joshScreen"
            href={item.links[0]}
            target="_blank"
            rel="noreferrer"
          >
            <img
              src={image}
              alt="JoSH AI counselling assistant welcome page"
              width="2080"
              height="1480"
              loading="lazy"
              decoding="async"
            />
          </a>
        )}
        <a
          className="postRef"
          href={item.postRef}
          target="_blank"
          rel="noreferrer"
          aria-label={item.title + " on LinkedIn"}
        >
          <FiLinkedin aria-hidden="true" /> LinkedIn post{" "}
          <FiArrowUpRight aria-hidden="true" />
        </a>
      </div>
    );
  }
  const order = item.photoOrder ?? [1, 2, 3];
  if (item.preview) {
    const { image, width, height, link, title, source, action } = item.preview;
    return (
      <a
        className="media resourcePreview"
        href={item.links[link]}
        target="_blank"
        rel="noreferrer"
      >
        <img
          src={image}
          width={width}
          height={height}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <div>
          {source && <small>{source}</small>}
          <strong>{title}</strong>
          <span>
            {action} <FiArrowUpRight aria-hidden="true" />
          </span>
        </div>
      </a>
    );
  }
  if (files.length)
    return (
      <div className="media gallery" data-count={files.length}>
        {order.map((number) => {
          const i = number - 1;
          const file = files[i];
          if (!file) return null;
          const label = item.alts?.[i] || item.title + " — " + (i + 1);
          return /\.(mp4|webm)$/i.test(file) ? (
            <video
              className="photo"
              key={file}
              controls
              playsInline
              preload="none"
              aria-label={label}
              src={assets[file]}
            />
          ) : (
            <a
              className="photo"
              key={file}
              href={assets[file]}
              target="_blank"
              rel="noreferrer"
            >
              <img
                loading="lazy"
                decoding="async"
                alt={label}
                src={assets[file]}
              />
            </a>
          );
        })}
      </div>
    );
  return null;
}
const email = "sattyashtikar@gmail.com";
function Profiles({ children }) {
  return (
    <div className="profiles">
      {children}
      <a
        aria-label="GitHub"
        title="GitHub"
        href="https://github.com/CoderSATTY"
        target="_blank"
        rel="noreferrer"
      >
        <FiGithub /> GitHub
      </a>
      <a
        aria-label="LinkedIn"
        title="LinkedIn"
        href="https://www.linkedin.com/in/satyam-ashtikar/"
        target="_blank"
        rel="noreferrer"
      >
        <FiLinkedin /> LinkedIn
      </a>
    </div>
  );
}

const Entry = memo(function Entry({ item, index }) {
  return (
    <article
      id={item.id}
      className="entry"
      style={{
        "--pos": positions[index],
        "--pin": (positions[index] > 0.5 ? 20 : 80) + "%",
      }}
    >
      <span className="node" aria-hidden="true" />
      <div className="panel">
        <div className="story">
          <div className="date">{item.date}</div>
          <h2>{item.title}</h2>
          {item.body && <Description text={item.body} links={item.links} />}
          {item.sections?.map(([name, description]) => (
            <div className="detail" key={name}>
              <h3>{name}</h3>
              <Description text={description} links={item.links} />
            </div>
          ))}
        </div>
        <Media item={item} />
      </div>
    </article>
  );
});
export default function App() {
  const [active, setActive] = useState("home");
  useEffect(() => {
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "instant" });
    // Web fonts can change line breaks across the journey during a cold load.
    function alignContact() {
      if (location.hash !== "#contact") return;
      document.fonts.ready.then(() => {
        if (location.hash === "#contact") {
          document.getElementById("contact").scrollIntoView({ block: "end" });
        }
      });
    }
    alignContact();
    window.addEventListener("hashchange", alignContact);
    const elements = document.querySelectorAll("main > section, footer");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting)
            setActive(entry.target.dataset.section || entry.target.id);
      },
      { rootMargin: "-40% 0px -40% 0px" },
    );
    elements.forEach((e) => observer.observe(e));
    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", alignContact);
    };
  }, []);
  return (
    <>
      <header>
        <nav aria-label="Main">
          <a
            href="#home"
            aria-current={active === "home" ? "location" : undefined}
          >
            About
          </a>
          <a
            href="#journey"
            aria-current={active === "journey" ? "location" : undefined}
          >
            Journey
          </a>
          <a
            href="#contact"
            aria-current={active === "contact" ? "location" : undefined}
          >
            Contact <FiArrowUpRight />
          </a>
        </nav>
      </header>
      <div className="meteors" aria-hidden="true">
        <i className="meteor" />
        <i className="meteor second" />
        <i className="meteor third" />
        <i className="meteor fourth" />
      </div>
      <FlightPath />
      <main>
        <section id="home">
          <div className="opening">
            <div className="pitch">
              <h1 aria-label="Satyam Ashtikar">
                <span className="signature" aria-hidden="true">
                  <span>Satyam</span>
                </span>
                <span className="word" aria-hidden="true">
                  {[..."Ashtikar"].map((letter, i) => (
                    <span className="letter" key={i} style={{ "--n": i + 5 }}>
                      <span>{letter}</span>
                    </span>
                  ))}
                </span>
              </h1>
              <p>
                I study mechanical engineering at IIT Indore and love developing
                software. My focus is machine learning and inference
                engineering, from training models to making them fast enough for
                real-time use.
              </p>
              <div className="actions">
                <a className="primary" href="#journey">
                  Explore my journey <FiArrowDown />
                </a>
                <Profiles />
              </div>
            </div>
            <blockquote className="motto">
              “I build <em>therefore</em> I am”
            </blockquote>
          </div>
        </section>
        <section id="journey" aria-label="My journey">
          {journey.map((item, index) => (
            <Entry key={item.id} item={item} index={index} />
          ))}
        </section>
      </main>
      <footer data-section="contact">
        <div className="contactCopy">
          <div className="kicker">Contact</div>
          <h2>Let’s talk.</h2>
          <p>
            I’m looking for internships and research opportunities in machine
            learning, inference engineering and software development.
          </p>
          <a className="email" href={"mailto:" + email}>
            {email}
            <FiArrowUpRight />
          </a>
          <Profiles>
            <a
              href="https://leetcode.com/u/WhileTrueSatty/"
              target="_blank"
              rel="noreferrer"
              aria-label="LeetCode @WhileTrueSatty"
              title="LeetCode"
            >
              <SiLeetcode aria-hidden="true" /> @WhileTrueSatty
            </a>
            <a
              href="https://codeforces.com/profile/Satty80085"
              target="_blank"
              rel="noreferrer"
              aria-label="Codeforces @Satty80085"
              title="Codeforces"
            >
              <SiCodeforces aria-hidden="true" /> @Satty80085
            </a>
          </Profiles>
          <div className="journeyEnd">
            <span>And the journey</span> continues…
          </div>
        </div>

        <a href="#home" className="return">
          Back to top <FiArrowUp />
        </a>
        <div className="lunar">
          <Moon />
          <Metrics />
        </div>
        <span id="contact" aria-hidden="true" />
      </footer>
    </>
  );
}
