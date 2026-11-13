# Civic Sense location search — implementation and validation

2026-11-12 · Base: `5ae057a` · No commits or pushes made.

## Provider and setup

Geoapify Address Autocomplete is used directly from the browser. It supports this interaction, returns address components and coordinates together, and works with the existing Leaflet/OpenStreetMap map without another SDK or dependency. Public Nominatim is retained only for the pre-existing reverse-geocoding path; its policy prohibits autocomplete.

Provider references reviewed:
- [Geoapify Address Autocomplete documentation](https://apidocs.geoapify.com/docs/geocoding/address-autocomplete/) — endpoint, JSON results, proximity bias and browser key restrictions.
- [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/) — autocomplete prohibition.

Setup:
1. Create a Geoapify project and browser API key with Address Autocomplete access.
2. Restrict the key to the exact allowed production origins/referrers in Geoapify. Configure a separate development key for localhost as appropriate. Check the account plan's attribution, quota and permitted-use requirements before deployment.
3. Add `VITE_GEOAPIFY_API_KEY=<your browser key>` to the existing local `client/.env`, or set it in the client build environment. Do not commit the actual environment file. The example contains an empty variable only.
4. Restart Vite or rebuild the client. Vite embeds `VITE_` variables in public browser assets: use a restricted public browser key, never a server secret.
5. Verify suggestions against the live provider and confirm quota/origin restrictions before release.

Without a key, the search field is disabled with a visible explanation; map, GPS and manual-coordinate controls remain usable. No credentials were invented or added. No package or backend changes were made.

## Behavior

- Shared labelled search in the public issue-map sidebar and report location picker.
- Three-character minimum, 300 ms debounce, six suggestions, loading/empty/error/retry states, clear action and a 12-second request timeout. Previous requests are aborted and generation-checked; old responses cannot replace a newer query. No automatic retry loop on rate limits.
- Geoapify proximity bias uses Chennai (`80.2707,13.0827`) without a geographic exclusion filter. Suggestions can therefore include valid places elsewhere. Result coordinates are validated before display.
- Selecting a result closes suggestions, displays the address and pans/zooms Leaflet to zoom 16. Reduced-motion users get navigation without animation. Previous map animation is stopped before a new place navigation.
- Public search uses separate place state and a distinct default Leaflet location pin, with a “Searched place” title/popup. Severity issue pins and the current complaint selection remain separate. Search does not change complaint filters or select a complaint. Explicitly choosing an issue or filter exits place navigation and restores the issue view.
- Report search updates existing scalar latitude/longitude and editable address fields from the provider response. It avoids an unnecessary reverse-geocoding request. The existing server still derives GeoJSON `[longitude, latitude]`; Leaflet uses `[latitude, longitude]`.
- GPS, coordinate entry, map clicks and Use map center share the same existing selection callback. A late GPS callback cannot replace a newer explicit choice. Reverse-geocoding requests are cancelled/ignored after a newer selection or modal closure. Unknown address fields remain editable rather than acquiring invented Chennai defaults.
- Arrow keys navigate suggestions, Enter selects, Escape closes the dropdown, and Tab keeps ordinary keyboard navigation. In the report modal, the first Escape closes the dropdown without dismissing the report. Combobox/listbox/option semantics, active descendant, visible focus and live result/error announcements are included.
- Provider attribution remains visible beside search guidance, including after selecting a result. The guidance says search text is sent to Geoapify. Searches are held only in component memory: no local-storage/history persistence, analytics or query logging was added. Confirmed report locations follow the existing report persistence behavior.

## Files changed

Modified:
- `client/.env.example`
- `client/src/components/ReportIssueModal.tsx`
- `client/src/components/map/CivicMap.tsx`
- `client/src/components/map/LocationPicker.tsx`
- `client/src/pages/MapPage.tsx`

Added:
- `client/src/components/map/LocationSearch.tsx`
- `client/src/components/map/LocationSearch.test.tsx`
- `client/src/components/map/PlaceNavigation.tsx`
- `client/src/services/geocoding.ts`
- `client/src/utils/locationSearch.ts`
- `client/src/utils/locationSearch.test.ts`
- `client/src/utils/locationSelection.ts`
- `client/src/utils/placeNavigation.ts`
- This report and three JPEG evidence images in `.impeccable/validation/location-search/`.

## Automated results

- Client: **79 tests passed**, 7 test files, including 16 new tests. New coverage includes debounce/minimum length, suggestion semantics, cyclic keyboard navigation, empty results, failures/retry, timeout, out-of-order responses, cancellation/cleanup, invalid coordinates, provider bias/limits, 429/403 handling, missing credentials, report coordinate mapping, GPS callback/error options and map navigation/reduced-motion arguments.
- Existing authentication, duplicate-flow, map-filter and motion tests passed.
- Server: **72 tests passed**, 3 files, including scalar-to-GeoJSON coordinate-order checks. Used the already-cached MongoDB archive extracted into a temporary test directory because the pre-existing cached executable is truncated. No packages installed.
- Client production build / TypeScript: passed. JS 552.98 kB (162.65 kB gzip), CSS 69.46 kB (16.78 kB gzip). Existing >500 kB JavaScript chunk warning remains.
- Server production build / TypeScript: passed.
- Impeccable detector: `[]` for changed map/modal surfaces.
- `git diff --check`: passed.
- ESLint attempted: unavailable, `eslint: not found`. No dependency installation or lint configuration changes.

## Browser validation and evidence

Used a temporary, explicitly labelled QA harness outside the repository, rendering the actual MapPage, LocationPicker and ReportIssueModal components. The harness supplied fixture issues and Geoapify-shaped responses through a temporary local endpoint. It did not change production provider code or write complaints. This is component/integration browser validation, not a live geocoding or authenticated end-to-end submission test.

Observed:
- Loading, multiple contextual suggestions, ArrowDown/ArrowUp + Enter selection, selected address, dropdown closure, and correct active-descendant option ID.
- Searched place marker alongside the unchanged selected issue and All Severities filter. Leaflet requested zoom-16 tiles after navigation.
- Critical filter produced zero issues and removed complaint View details; searching itself did not alter the active filter.
- Empty results and injected HTTP 429 presented recovery text; Escape closed suggestions.
- Picker selection produced latitude `13.0067`, longitude `80.2578`, and QA output GeoJSON `[80.2578,13.0067]`.
- Actual report form selection populated Adyar/Chennai/Chennai/Tamil Nadu and advanced to Issue Details, passing the existing location-step validation.
- GPS callback path updated `13.04,80.24` using a labelled test geolocation fixture. Manual coordinates `12.5,79.8`, map clicking and keyboard Use map center also updated selection.
- Report-modal hook ordering and Escape propagation defects found during the first pass were corrected and rechecked. Closing the modal also cancels reverse lookup and clears its pending indicator.
- At 360, 390 and 414 CSS px, report and public-map dropdowns remained inside the viewport, with no horizontal page overflow. Desktop layout was inspected with a 1280 CSS px viewport. Some immediate resize reads lagged; only reads reporting the requested actual width were used.

Evidence:
- [390px report autocomplete](report-390.jpg)
- [390px public map autocomplete](map-390.jpg)
- [Desktop public map autocomplete](map-desktop.jpg)

Screenshots carry the QA fixture label. Captured image dimensions are 390×843 for mobile and 1274×844 for desktop; these are screenshot output dimensions, distinct from the configured CSS viewport.

## Remaining limitations

- No real Geoapify browser key is configured. Live provider coverage, result relevance, account quota and origin restrictions remain unverified. Production suggestions require the documented setup.
- Physical GPS permission/device accuracy and an actual OS reduced-motion preference were not exercised. GPS callbacks were fixtures; reduced-motion navigation arguments have automated coverage.
- No screen-reader session, physical-device testing or animation performance trace was performed.
- No authenticated report submission or duplicate-check request was browser-tested in this pass. Existing automated reporting/duplicate tests passed; the fixture report form was checked through location validation only.
- The existing Nominatim reverse-geocoding dependency and OpenStreetMap tile availability still affect manual/GPS workflows. Incomplete provider address components must be reviewed/filled by the resident.
- Existing bundle-size warning and unavailable ESLint remain.

## Suggested commits (not created)

1. `feat(geocoding): add cancellable address autocomplete with Geoapify` — provider adapter, controller, public-key example.
2. `feat(map): add accessible place search and map navigation` — shared combobox, navigation and public map integration.
3. `feat(reporting): populate report locations from address search` — picker, GPS callback helper, reverse-lookup cancellation and form integration.
4. `test(map): cover location search and coordinate selection` — focused tests.
5. `docs: document geocoding setup and browser validation` — report and evidence.

Stage by hunk if splitting shared utilities between these boundaries. Keep helper imports with their implementations so intermediate commits build.
