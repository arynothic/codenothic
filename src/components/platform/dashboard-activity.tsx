"use client";

import { Activity } from "lucide-react";
import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { activityCalendar, activityDateKey, lastSevenDays, type ActivityDay } from "@/features/users/activity";

const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const offsets: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
const fullDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const monthName = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
const weekdayName = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });
const submissionLabel = (count: number) => `${count.toLocaleString("en")} ${count === 1 ? "submission" : "submissions"}`;

export function DashboardActivity({ activity, now }: { activity: ActivityDay[]; now: Date }) {
  const [weeks, setWeeks] = useState(12);
  const [selected, setSelected] = useState(activityDateKey(now));
  const grid = useRef<HTMLDivElement>(null);
  const calendar = activityCalendar(activity, now, weeks);
  const activeIndex = calendar.cells.findIndex((cell) => cell.key === selected);
  const selectedIndex = activeIndex < 0 || activeIndex > calendar.todayIndex ? calendar.todayIndex : activeIndex;
  const selectedDay = calendar.cells[selectedIndex];
  const recent = lastSevenDays(activity, now);
  const max = Math.max(1, ...recent.map(({ value }) => value));

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const offset = offsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    const next = calendar.cells[index + offset];
    if (next && !next.future) grid.current?.querySelector<HTMLButtonElement>(`[data-day="${next.key}"]`)?.focus();
  }

  return <section className="dashboard-widget dashboard-activity" aria-labelledby="dashboard-activity-title">
    <header className="dashboard-widget-header">
      <h2 id="dashboard-activity-title"><Activity size={18}/> Activity</h2>
      <select className="dashboard-period" aria-label="Activity period" value={weeks} onChange={(event) => setWeeks(Number(event.target.value))}>
        <option value={4}>4 weeks</option>
        <option value={12}>12 weeks</option>
        <option value={26}>26 weeks</option>
      </select>
    </header>
    <p className="dashboard-activity-total"><strong>{submissionLabel(calendar.submissions)}</strong><span aria-hidden="true">·</span>{calendar.activeDays} {calendar.activeDays === 1 ? "active day" : "active days"}</p>
    <div className="dashboard-heat-scroll">
      <div className="dashboard-heat-layout" style={{ "--heat-weeks": weeks } as CSSProperties}>
        <div className="dashboard-heat-weekdays" aria-hidden="true">{weekdayLabels.map((day) => <span key={day}>{day}</span>)}</div>
        <div className="dashboard-heat-months" aria-hidden="true">{calendar.cells.map(({ day, key }, index) => {
          if (index % 7 !== 0 || (index > 0 && day.getUTCMonth() === calendar.cells[index - 7].day.getUTCMonth())) return null;
          return <span key={key} style={{ gridColumn: index / 7 + 1 }}>{monthName.format(day)}</span>;
        })}</div>
        <div className="dashboard-heat-grid" ref={grid} key={weeks} role="group" aria-label="Daily submissions by week">
          {calendar.cells.map(({ day, key, count, level, future }, index) => {
            if (future) return <span key={key} className="dashboard-heat-cell" aria-hidden="true" data-future/>;
            const label = `${fullDate.format(day)} · ${submissionLabel(count)}`;
            return <button
              key={key}
              type="button"
              className="dashboard-heat-cell"
              data-day={key}
              data-level={level}
              title={label}
              aria-label={label}
              aria-pressed={index === selectedIndex}
              tabIndex={index === selectedIndex ? 0 : -1}
              onClick={() => setSelected(key)}
              onFocus={() => setSelected(key)}
              onKeyDown={(event) => moveFocus(event, index)}
            />;
          })}
        </div>
      </div>
    </div>
    <div className="dashboard-heat-footer">
      <span aria-live="polite">{fullDate.format(selectedDay.day)} · {submissionLabel(selectedDay.count)}</span>
      <div className="dashboard-heat-scale" aria-hidden="true">
        <span>Less</span>{[0, 1, 2, 3, 4].map((level) => <i key={level} data-level={level}/>)}<span>More</span>
      </div>
    </div>
    <div className="dashboard-week">
      <h3>Last 7 days</h3>
      <div className="dashboard-week-chart" role="img" aria-label={recent.map(({ day, value }) => `${fullDate.format(day)}, ${submissionLabel(value)}`).join(". ")}>
        {recent.map(({ day, value }) => <div key={activityDateKey(day)} title={`${fullDate.format(day)} · ${submissionLabel(value)}`} aria-hidden="true">
          <span className="dashboard-week-bar"><i style={{ height: `${value / max * 100}%` }}/></span>
          <span>{weekdayName.format(day)}</span>
        </div>)}
      </div>
    </div>
  </section>;
}
