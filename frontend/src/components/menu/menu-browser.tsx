"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import FoodCard from "@/components/ui/food-card";
import { catalog } from "@/data/menu";
import styles from "./menu-browser.module.css";

import { useLiveFoods } from "./live-catalog";

export default function MenuBrowser() {
  const { foods, message, restaurant, slug } = useLiveFoods();
  const categories = Array.from(new Set([...(slug ? [] : catalog.categories), ...foods.map(food => food.category)]));
  const sections = categories.map(name => ({
    name,
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    items: foods.filter(food => food.category === name),
  }));
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(sections[0]?.id ?? "");
  const page = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const search = query.trim().toLowerCase();
  const matches = sections.map(section => ({
    ...section, items: section.items.filter(item => item.name.toLowerCase().includes(search)),
  })).filter(section => section.items.length);
  const count = matches.reduce((total, section) => total + section.items.length, 0);

  useEffect(() => {
    const header = document.querySelector("header");
    const toolbar = controls.current;
    const root = page.current;
    if (!header || !toolbar || !root) return;
    const headings = Array.from(root.querySelectorAll<HTMLElement>("h2[id]"));
    let offset = 0;
    let frame = 0;
    function updateActive() {
      frame = 0;
      const current = headings.filter(heading => heading.getBoundingClientRect().top <= offset + 4).pop();
      setActive(current?.id ?? headings[0]?.id ?? "");
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(updateActive);
    }
    function measure() {
      if (!header || !toolbar || !root) return;
      const height = header.getBoundingClientRect().height;
      const mobile = getComputedStyle(toolbar).position === "sticky";
      offset = height + (mobile ? toolbar.offsetHeight : 0) + 12;
      root.style.setProperty("--header-height", height + "px");
      root.style.setProperty("--jump-offset", offset + "px");
      schedule();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(toolbar);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, [search, foods]);

  return <div className={styles.page} ref={page}>
    <div className={styles.shell}>
      <div className={styles.intro}>
        <h1>{slug ? restaurant?.name ?? "Restaurant" : <>Food<span>ix</span></>} Menu</h1>
        <span role="status">{count} {count === 1 ? "dish" : "dishes"}</span>
      </div>
      <div className={styles.controls} ref={controls}>
        <label className={styles.field}>Search dishes
          <span className={styles.inputWrap}><Search size={17} aria-hidden="true" />
            <input type="search" placeholder="Search by dish name" value={query} onChange={e => {
              setQuery(e.target.value);
              if (page.current && page.current.getBoundingClientRect().top < 0) {
                window.scrollTo({ top: 0, behavior: "instant" });
              }
            }} />
          </span>
        </label>
        <label className={styles.jump}>Jump to category
          <span className={styles.selectWrap}>
            <select disabled={!matches.length} value="" onChange={e => {
              const heading = document.getElementById(e.target.value);
              if (!heading) return;
              window.location.hash = heading.id;
              heading.focus({ preventScroll: true });
              heading.scrollIntoView({ block: "start" });
            }}>
              <option value="" disabled>{matches.length ? "Choose category" : "No matches"}</option>
              {matches.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </span>
        </label>
      </div>
      {matches.length > 0 && <nav aria-label="Menu categories" className={styles.sidebar}>
        <h2>Categories</h2>
        {matches.map(s => <a key={s.id} href={`#${s.id}`} aria-current={active === s.id ? "location" : undefined}>
          <span>{s.name}</span><small>{s.items.length}</small>
        </a>)}
      </nav>}
      <div className={styles.sections}>
        {matches.map(section => <section aria-labelledby={section.id} key={section.id}>
          <div className={styles.sectionHeading}><h2 id={section.id} tabIndex={-1}>{section.name}</h2>
            <span>{section.items.length} {section.items.length === 1 ? "dish" : "dishes"}</span>
          </div>
          <div className={styles.cards}>{section.items.map((food, index) =>
            <FoodCard key={food.id} food={food} light eager={section === matches[0] && index === 0} />
          )}</div>
        </section>)}
        {message && <p role="status">{message}</p>}
        {!message && !count && <div className={styles.empty}><h2>No matching dishes</h2>
          <p>Try a different dish name.</p><button onClick={() => setQuery("")}>Clear search</button>
        </div>}
      </div>
    </div>
  </div>;
}
