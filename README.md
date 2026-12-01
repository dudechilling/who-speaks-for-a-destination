# Who speaks for a destination?

An undergraduate research atlas for CMNS 3500 at Thompson Rivers University, comparing the language and documented board affiliations of five British Columbia regional tourism organizations.

**[Open the research atlas](https://dudechilling.github.io/who-speaks-for-a-destination/)**

| Resource | Contents |
| --- | --- |
| [Language workbook](RDMO_about_coding_review.xlsx) | 23 About-page captures, source inventory, clause annotations and codebook |
| [Governance workbook](governance.xlsx) | Dated board rosters, affiliation classifications and source register |
| [Methodology](methodology.md) | Scope, evidence, coding and limitations |
| [AI disclosure](site/content/ai-disclosure.md) | Public disclosure (currently awaiting researcher approval) |
| [Website](site/) | Research exhibit and workbook-driven analysis interface |

The Language workbook distinguishes researcher-reviewed annotations from unreviewed machine proposals. Governance research remains exploratory and has not been fully verified by the researcher.

## Publication

The two root XLSX files are the canonical datasets. The browser can import and export workbooks locally; it does not write to GitHub. A commit to `main` triggers validation and publication through GitHub Pages. The deployment stages and verifies content-addressed copies of both workbooks.

Site editorial text lives in `site/content/`; release verification uses `scripts/version_site_assets.py`. The repository's earlier development records remain available in [Git history](https://github.com/dudechilling/who-speaks-for-a-destination/tree/6e5e2da8fd3304691b6abdbe2b87c9fa7f81784a) and on the existing [archived branch](https://github.com/dudechilling/who-speaks-for-a-destination/tree/archived).
