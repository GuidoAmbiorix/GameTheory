# Una guía para la acción: rename and "La mesa" design

Approved by the user on 2026-12-22 from the mockups (option A).

The product work is split into four projects, each shipped on its own:

1. **Name and design (this spec).**
2. Members: invitation link, founder approval, personal key per member. Needs server-side accounts, content served only to accepted members, and a private repository; the current lock is client-side only.
3. Specialties: books and games for the nine specialties.
4. Matches between members: turn-based first (chess, Nim, Hex), hidden-information games later.

## Scope of project 1

- Name everywhere the user sees it: "Una guía para la acción". Internal keys (database name, `GT-` save codes, `gt-*` storage keys, `--gt-*` variables) do not change, so saved progress survives.
- Palette: warm black, brass as primary, oxblood for progress, steel as the secondary/rival colour, red only for errors. Bodoni Moda for headings, Instrument Sans for the interface, Literata for reading.
- Home: round table with nine seats. A seat fills with the share of its chapters read. Seats without books say so.
- Action of the day: one real-life application taken from a chapter already read (or from the next chapter when nothing was read before today). It is the same all day on every device and marking it done is the existing mission (+120 XP).
- Reader: Papel, Sepia and Noche, remembered on the device.
- Lock screen, navigation, icons and manifest follow the design.
