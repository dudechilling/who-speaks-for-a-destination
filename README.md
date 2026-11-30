# Who speaks for a destination?

A workbook-backed research atlas for CMNS 3500 at Thompson Rivers University.

**Public website:** https://dudechilling.github.io/who-speaks-for-a-destination/

## The published evidence

**Language — one canonical workbook:** [RDMO_about_coding_review.xlsx](RDMO_about_coding_review.xlsx) is the sole canonical language workbook. Phase 01A contains 36 recovered, source-only About-page captures and a 41-record discovery inventory. Source blocks preserve recovered headings, paragraphs and list items. All active blocks are uncoded and marked “Awaiting researcher review.” Two likely duplicate capture pairs remain separately selectable until their substantive comparison is documented.

Human review is recorded separately in human_* fields. Empty review fields are not accepted findings. Only some headings and paragraph boundaries have been checked against original captures; the boundary_basis column distinguishes screenshot-checked, DOM-locator and unverified groups. The website shows selected indexed passages, not necessarily entire historical webpages.

**Governance — exploratory evidence register:** [governance.xlsx](governance.xlsx) contains README, Board, Sources and Snapshots. It pairs 23 sampled About-page periods with 20 selected board observations and three explicit gaps. Its machine-proposed affiliation categories adapt IRTS 2008 and ISIC Rev. 4 for governance analysis; definitions, prior labels and coding rationales are retained in the workbook. The roster evidence and categories have not been fully verified by the researcher.

The [source register](corpus/sources.csv) and [methodology](methodology.md) document source selection, attribution, scope and uncertainty. Timeline dates are source observations, not automatically the original publication dates.

The retained-source reconciliation is recorded in [the longitudinal inventory](corpus/longitudinal_inventory.csv) and its [year-by-year coverage matrix](corpus/longitudinal_coverage.csv). These are working discovery records, not a second coding dataset and not a claim that an unlisted year had no page.

## Adjudication: browser → Excel → GitHub

1. Open **Language** and select an organization, observed year and, where present, capture. The visible blocks are source material only; the analytical fields state “Not coded.”
2. The former clause proposals and segmentation are preserved privately at the Phase 01A archival reference. They are not part of the active workbook or public interface while Earl and ChatGPT develop the codebook.
3. Open the exported workbook in Excel. Inspect every correction and review status against the original source. Browser approval alone is not authenticated source verification.
4. Replace the canonical workbook on GitHub main after manual inspection. GitHub Pages republishes the reviewed file, with changes preserved in Git history. Browser storage is local only; it does not write to GitHub.

Browser storage remains local and can be cleared. Export before switching browsers or clearing local data. Local workbook imports change only the visitor's current browser session. The published version changes only through a GitHub commit.

The public mini-site no longer has a private researcher connection or approval API. Prior reviewer-server code remains recoverable from Git history.

## Editing the public site

The Home blurbs are Markdown under [site/content/home/](site/content/home/). Profiles and current RDMO website links are edited under [site/content/profiles/](site/content/profiles/). Edit these on main to republish. Profile blurbs remain explicitly labelled editorial placeholders.

The five independent regional organizations appear on Language and Governance; coding review is accessed from Language’s workbook menu. Vancouver, Coast & Mountains remains hatched on the official geography for context. Language opens in Timeline by default; Tables show source-specific thematic search cues, not human-confirmed findings.

The [AI disclosure](site/content/ai-disclosure.md) is explicitly labelled placeholder material. It must be replaced with an accurate account before final publication.

## Historical scope and source rights

The project compares historical and contemporary institutional self-description across five regional organizations. The earlier broader research plan is preserved on the [archived](https://github.com/dudechilling/who-speaks-for-a-destination/tree/archived) branch.

The public language workbook reproduces third-party excerpts for educational research. The case-specific Canadian fair-dealing rationale and residual legal risks are detailed in [methodology.md](methodology.md#publication-and-fair-dealing-assessment). It is not permission from source publishers or a guarantee against reuse restrictions. Private full-page captures and the larger unpublished local workbook remain outside this deployment.
