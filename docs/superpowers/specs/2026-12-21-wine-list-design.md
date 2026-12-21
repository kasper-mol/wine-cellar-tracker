# Wine list ("wines worth trying"): design

Status: draft for review. No code written yet.

## Goal

Bring the wine bucket list (Excel, 2,427 wines: France 834, Italy 773, Spain 433, Germany 387) into the app, show it where you are already reading about a region or appellation, and track what you want to try and have tried.

Not a goal: a shop, live price checking, or community ratings.

## Decisions (made by you)

| Topic | Decision |
|---|---|
| Audience | Logged-in users only |
| Updates | Edit in the app and re-import Excel |
| Re-import clashes | Preview shows new, changed and clashing wines; you decide before anything saves |
| Missing places | Add them to the database, hidden (`is_active = false`) |
| Wines on hidden places | Still shown on every visible parent (region, then country) and in the Wine list, with the hidden place as plain text |
| Placement | Short list on country, region and appellation pages, plus one Wine list page |
| Tried marks | Manual, with a suggestion when you drink a matching cellar bottle |
| Ratings | Same system as the cellar (1 to 100); the Excel "My rating" column is ignored |
| Personal short list | Each user adds wines from the global list to their own "Want to try" list |

## Approaches considered

1. **Extend `reference_wines` (chosen).** The table is empty and already has name, producer, grapes, vintage, style, texts and country/region/appellation links.
2. New separate table. Cleaner start, but duplicates what exists.
3. Static JSON file in the app. No database work, but no editing, no per-user marks and no login restriction.

## Data

### `reference_wines` additions

- `price` (EUR), `price_status`, `price_checked` (date)
- `shop_name`, `buy_url`, `buy_vintage` (text, since values include "NV")
- `highlights` (text array, e.g. "Great value", "Hidden gem")
- `style_detail`, `why_producer`, `vintage_notes`
- `source_region`, `source_appellation` (the Excel text). Shown when the linked place is hidden or missing; keeps the vineyard name.
- `edited_fields` (text array): which fields were changed in the app, used by the import preview

Mapping: "Why this wine" to `why_notable`, "Grapes" to `varietal`.

`style` allows only red, white, rosé, sparkling, dessert. The Excel also has Sweet (107), Fortified (42), Orange (10) and Other (1). Proposal: widen the check on `reference_wines` only to add `fortified` and `orange`, map Sweet to `dessert`, leave `wines` unchanged.

Read access changes from public to authenticated. Writes stay admin-only.

### `user_reference_wines` (new)

One row per user and wine: `status` (`want` or `tried`), `rating` (1 to 100, as in the cellar), `notes`, `date_tried`, `added_at`. Each user reads and writes only their own rows. All "Tried?" values in the Excel are currently empty, so there is nothing to carry over.

## Placing wines

The Excel has 67 region names and 1,465 appellation strings, which do not match the app directly.

1. A hand-checked table maps each Excel region to an app region. The "gap-fill" groups mix regions, so those are placed by appellation.
2. A matcher reduces each appellation string to an appellation: drop "DOC/DOCG/DO", vineyard names and brackets, map "1er Cru ..." to its village.
3. Unmatched strings go into a review file for you to check before anything loads.
4. Missing regions and appellations are created hidden. Main appellations only, never one per vineyard. Jura, Savoie and Bugey stay off.

Note: switching a new place on also shows it everywhere else, so it will have no description or map until you add them.

## Which page shows a wine

Every wine stores its country, region and (where known) appellation. A page lists all wines below it, whether or not the lower place is switched on.

| Wine's appellation | Wine's region | Shown on |
|---|---|---|
| visible | visible | appellation, region, country |
| hidden or unknown | visible | region, country |
| any | hidden | country (if visible) |

The Wine list shows every wine. A hidden place appears as plain text, never as a link.

## Screens

**Country, region and appellation pages:** "Wines worth trying" section. Country and region pages add a region or appellation filter and label each row with its place.

```
Wines worth trying                       7 of 35 tried
[All] [Red] [White]   [Great value] [Hidden gem]   Price: any v

Producer, wine                 Barolo        € 45    Tried
  Why this wine, one line
Producer, wine                 Barbaresco    € 38    + Want

Show all 35 >
```

- About 8 wines first, then "Show all" opens the Wine list already filtered.
- A row expands to: producer background, vintage notes, shop link with "price checked" date, your rating and notes.

**Wine list page** (`/wines-to-try`): search, filters (country, region, appellation, type, highlight, price band, status), sort by price or name, loaded in pages (the database returns at most 1,000 rows per request).

**My list** (a tab on the Wine list page, `/wines-to-try?view=mine`, also linked in the menu): your own short list.

- "+ Want" on any wine, on any page, adds it; pressing again removes it.
- Two groups: *Want to try* and *Tried*. Marking a wine tried moves it, with rating, notes and date.
- Same search, filters and sorting as the full list. Newest additions first by default.
- One list per user, private. Named lists (for example "Italy trip") are not included.

**Admin** (`/manage/wine-list`): edit and add wines, upload Excel, review the preview.

## Re-import

- Each wine gets a permanent ID. The first import matches on producer, wine and appellation (no duplicates in the current file). The app can export the list with an ID column; use that file for later edits so renames are not read as new wines.
- Preview groups: new, changed, clashing (changed in the app and in Excel), missing from the file. Missing wines are never deleted without your tick.
- Tried marks are never touched by an import.

## Cellar link

When you log a bottle as drunk and its producer and name closely match a list wine, the app asks "Mark as tried?" with the rating from that bottle filled in. A matching wine on your want list moves to tried. Never automatic.

## Build order

1. Database changes, places and matcher, review of unmatched appellations, one-time load.
2. Country, region and appellation sections with want/tried marks and My list.
3. Full Wine list page (search and filters).
4. Admin editing, export and Excel re-import.
5. Cellar suggestion.

Each step is usable on its own. Step 4 is the largest and can wait, since the first load happens in step 1.

## Open points

- Critic notes and scores are quoted in the texts. Login-only lowers exposure but does not remove the question; revisit before opening sign-up widely.
- Prices were checked late October to early November 2026 and will age. The date is shown next to each price.
