// Cut idle gaps out of active time. Both lists hold [start, end] pairs in time order.
export function withoutGaps(intervals, gaps) {
  const active = [];
  for (const [start, end] of intervals) {
    let cursor = start;
    for (const [from, to] of gaps) {
      if (from >= end || to <= cursor) continue;
      if (from > cursor) active.push([cursor, from]);
      cursor = to;
    }
    if (cursor < end) active.push([cursor, end]);
  }
  return active;
}
