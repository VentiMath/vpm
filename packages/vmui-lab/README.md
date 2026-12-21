# vmui-lab

Responsive note and notification grids and the activity timeline used by
VentiMath. This independent implementation targets `@mui/lab` 9.0.0-beta.11
and checks the app's 7.0.0-beta.14 behavior too. Use one copy of React 19.3
and `vmui-material` 9.5 across Lab and the rest of the app.

```tsx
import Masonry from "vmui-lab/Masonry";
import {
  Timeline, TimelineItem, TimelineSeparator,
  TimelineDot, TimelineConnector, TimelineContent,
} from "vmui-lab";

<Masonry columns={{ xs: 1, sm: 2, md: 3, lg: 4, xl: 5 }} spacing={2}>
  {notes.map(note => <article key={note.id}>{note.title}</article>)}
</Masonry>

<Timeline position="right" sx={{ "& .MuiTimelineItem-root:before": { display: "none" } }}>
  {events.map((event, index) => (
    <TimelineItem key={event.id}>
      <TimelineSeparator>
        <TimelineDot color="primary" />
        {index + 1 < events.length && <TimelineConnector />}
      </TimelineSeparator>
      <TimelineContent>{event.title}</TimelineContent>
    </TimelineItem>
  ))}
</Timeline>
```

## Layout

Masonry assigns each visible card to the shortest column. Ties go to the
first column. Set `sequential` for round-robin placement. The theme supplies
spacing and breakpoints. A sixth column at `xxl` requires a theme that defines
that breakpoint. Use stable keys and one direct DOM element per card.

The grid changes CSS order without moving the DOM nodes. Keyboard traversal
keeps source order. Resize and mutation observers, image loads and viewport
changes schedule a measurement in the grid's own window. Transforms such as
a note's entrance animation do not affect the measured card height. For
server rendering, supply `defaultHeight`, `defaultColumns` and `defaultSpacing`
together to reserve space until measurement. Initial columns generate one
rule per column and are limited to 1,024.

Timeline supports left, right and alternating rows, optional
`TimelineOppositeContent`, primary and secondary colors, separators and
connectors. Each component has a default subpath export and a named root
export. Component classes and `sx` use the shared Material theme.

The scope is these eight components. Other Lab components, the full set of
legacy props and Lab-wide theme type augmentation are outside this package.
See [checks and integration](../../scripts/mui-lab-conformance) and
[server-rendering measurements](bench/results/README.md).
