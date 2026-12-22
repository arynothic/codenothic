import { activityCalendar, type ActivityDay } from "@/features/users/activity";

export function ActivityHeatmap({ activity }: { activity: ActivityDay[] }) {
  const { cells } = activityCalendar(activity, new Date(), 26);
  return <figure aria-label="Submission activity over the last 26 weeks">
    <div className="heat-scroll"><div className="heat-map">{cells.map(({ key, count, level, future }) => future
      ? <span key={key} className="heat-cell" aria-hidden="true" style={{ visibility: "hidden" }}/>
      : <span key={key} className={`heat-cell heat-${level}`} title={`${key} · ${count} submissions`} aria-label={`${key}, ${count} submissions`}/>)}</div></div>
    <figcaption className="muted">Submission activity · last 26 weeks</figcaption>
  </figure>;
}
