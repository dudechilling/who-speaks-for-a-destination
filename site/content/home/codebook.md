---
title: Codebook
version: '0.9'
status: Researcher review pending
---

# Codebook

*Version 0.9 — clarifies clause boundaries, adds institutional priorities and represented beneficiaries, and requires explanatory notes for Other. Existing codes and annotations remain unchanged until reviewed. Reconfirm page completion under v0.9.*

The Language page of this mini-site compares the language used by B.C.'s five independent regional destination management organizations (RDMOs) to describe their work and the people they serve. The aim was to see whether their priorities shifted from economic and industry development toward community development, and whether their language placed more emphasis on residents over time.

About pages from 1995–2026 were selected based on their availability through the organizations' websites and archived copies from the Internet Archive's Wayback Machine. If a collected page had no significant changes from the previous available version, only the earlier version was included (e.g., if the wording in 2004 and 2005 was identical, 2004 was kept and 2005 was excluded from the timeline).

The pages were divided into clauses and coded using the structure below. Systemic functional linguistics (SFL) helped identify what was happening and who was involved. The coding also identified the priorities and beneficiaries expressed in the text. Critical discourse analysis (CDA) helped examine these changes in their wider context.

The intended workflow is for the researcher to code the earliest and latest available About pages for each RDMO, then use reviewed examples to guide any authorized AI proposals for intermediate pages. The researcher will accept, edit or reject proposals. At present, the first reference page is under review. Charts and tables count reviewed annotations; they do not establish complete coverage of every document or independently verify organizational conduct.

The examples below illustrate the categories in a tourism context; they are not quotations or coded findings from the corpus.

## Coding fields

| ID | Label | Tooltip |
|---|---|---|
| `process_type` | Process type | Classify the represented process, not its presumed social effect. Example: “We promote the region” uses a material process; an institutional meeting or joint planning activity normally represents material action, not physiological behaviour. |
| `process` | Process | Select the exact original words expressing the process, including relevant auxiliaries and non-finite markers. Example: “Programs will be developed” → will be developed. |
| `participants` | Participants | Assign grammatical roles before interpreting social groups. Pronouns are explicit; select their source words and note the referent if useful. A location, source or time is normally circumstantial, not a participant. Example: “We support operators in the region” → We (Actor); operators (Goal); in the region (location, not coded as a participant). |
| `voice` | Voice | Use the active/passive distinction where grammatically applicable. For this project, relational and existential clauses use Not applicable. Example: “The region is promoted by the RDMO” is passive; “We are an association” is not applicable. |
| `institutional_priority` | Institutional priority | Code the stated objective or area of work, not all possible consequences. Add multiple priorities only when each has textual support. Example: “We attract visitors and increase their spending” expresses destination marketing and economic development across its processes. |
| `represented_beneficiary` | Represented beneficiary | Identify a group or destination explicitly presented as benefiting, or clearly recoverable as the beneficiary from nearby text. Do not infer a benefit merely from tourism growth, location, participation or organizational ownership. Example: “We provide grants to members” → organizational members; “We attract visitors to the region” does not by itself identify residents as beneficiaries. |

## Process types

| ID | Label | Tooltip |
|---|---|---|
| `material` | Material | Doing or happening, such as building or developing. Example: “We develop marketing campaigns.” |
| `mental` | Mental | Thinking, feeling, wanting or perceiving. Example: “We believe tourism can benefit communities.” |
| `relational` | Relational | Being, having, describing or identifying. Example: “We are a regional tourism association.” |
| `verbal` | Verbal | Saying or communicating. Example: “We announce new tourism initiatives.” |
| `behavioural` | Behavioural | Physiological or psychological behaviour. Do not classify routine institutional activity as behavioural merely because people perform it. Example: “Visitors watch the annual festival.” |
| `existential` | Existential | Expressing the existence of something. Example: “There are five visitor centres in the region.” |
| `unclear` | Unclear | The process type needs further review. Example: “We see opportunities” could refer to perception or recognition; review the context. |

## Participant roles

| ID | Label | Tooltip |
|---|---|---|
| `actor` | Actor | Material: who or what is grammatically represented as performing the action? Classify the actual Actor, not an associated stakeholder. Example: “Visitor feedback drives change” → Visitor feedback (Non-social Actor). |
| `goal` | Goal | Material: who or what is acted upon or affected? Example: “We develop new trails” → new trails. |
| `recipient` | Recipient | Material: who or what receives a transferred good, service or benefit? Do not use Recipient for geographical location or a funding source merely because it follows a preposition. Example: “We give members grants throughout the region” → members. |
| `client` | Client | Material: for whom is the action performed? Example: “We prepare marketing materials for operators” → operators. |
| `scope` | Scope | Material: what specifies the action without being affected by it? Example: “We conduct a tourism survey” → a tourism survey. |
| `senser` | Senser | Mental: who thinks, feels, wants or perceives? Example: “We believe in sustainable tourism” → We. |
| `phenomenon` | Phenomenon | Mental: what is thought, felt, wanted or perceived? Example: “We value community partnerships” → community partnerships. |
| `carrier` | Carrier | Relational: who or what is being described? Example: “Our region is diverse” → Our region. |
| `attribute` | Attribute | Relational: select the complete quality, class membership or status assigned to the Carrier, including meaningful quantifiers. Example: “We are one of three associations” → one of three associations. |
| `token` | Token | Relational: who or what is being identified? Example: “Our mission is tourism promotion” → Our mission. |
| `value` | Value | Relational: what supplies the identifying meaning? Example: “Our mission is tourism promotion” → tourism promotion. |
| `possessor` | Possessor | Relational possession: who or what has something? Use the source pronoun when present rather than substituting its referent. Example: “It has 200 members” → It. |
| `possessed` | Possessed | Relational: what is possessed? Example: “Our association has 200 members” → 200 members. |
| `sayer` | Sayer | Verbal: who communicates? Example: “The association announces new programs” → The association. |
| `receiver` | Receiver | Verbal: who receives the communication? Example: “We inform members about changes” → members. |
| `verbiage` | Verbiage | Verbal: what is said or communicated? Example: “We announce our annual priorities” → our annual priorities. |
| `target` | Target | Verbal: who or what is addressed by a directed verbal action, such as praise or criticism? Example: “We thank local tourism operators” → local tourism operators. |
| `behaver` | Behaver | Behavioural: who performs the behaviour? Example: “Visitors watch the parade” → Visitors. |
| `behaviour` | Behaviour | Behavioural: what behaviour is expressed by an additional participant? Example: “Visitors breathe a sigh of relief” → a sigh of relief. |
| `existent` | Existent | Existential: who or what exists? Example: “There are tourism businesses throughout the region” → tourism businesses. |
| `other_role` | Other | A participant with a role outside this list. Example: “We show visitors the region” → review any participant outside the listed roles. |
| `unclear_role` | Unclear | The participant's role needs further review. Example: “We support development” → review whether development is Goal or Scope. |

Use exact original words for explicit processes and participants. An explicit pronoun is a participant even if its referent appears in an earlier clause. An implicit participant is absent from the selected clause but recoverable from its immediate grammatical or discourse context; record the recoverable identity rather than guessing. An omitted participant is absent and cannot be reliably identified. Keep a program, its administering organization and its members distinct unless the source establishes their relationship. For material agency, classify an abstract or inanimate Actor as Non-social Actor unless the wording represents an identifiable social actor performing the action.

## Voice

| ID | Label | Tooltip |
|---|---|---|
| `active` | Active | The clause uses active voice, as in “We develop programs.” Example: “We market the destination.” |
| `passive` | Passive | The clause uses passive voice, as in “Programs are developed.” Example: “The destination is marketed by our association.” |
| `not_applicable` | Not applicable | Project convention for relational and existential clauses, and other clauses without an applicable active/passive contrast. Example: “We are a non-profit association.” |
| `unclear` | Unclear | Voice needs further review. Example: “Our work is supported” may require context to identify a process and its voice. |

## Institutional priorities

| ID | Label | Tooltip |
|---|---|---|
| `destination_marketing` | Destination marketing | Promoting destinations and attracting or retaining visitors. Example: “We attract visitors to the region.” |
| `economic_development` | Economic development | Growing spending, employment, revenue, investment or economic activity. Explicit spending and revenue objectives belong here, not automatically under destination marketing. Example: “We increase regional tourism revenue.” |
| `industry_development` | Industry development | Supporting tourism businesses, operators or industry capacity. Example: “We train tourism operators.” |
| `community_development` | Community development | Improving residents' well-being, quality of life, services or community capacity. Example: “We improve residents’ quality of life.” |
| `environmental_stewardship` | Environmental stewardship | Protecting, restoring or responsibly managing the environment. Example: “We protect natural areas.” |
| `indigenous_tourism` | Indigenous tourism | Supporting Indigenous-led tourism, enterprises or experiences. Example: “We support Indigenous-led visitor experiences.” |
| `coordination_partnerships` | Coordination and partnerships | Collaborating, consulting or coordinating work with others. Example: “We work with local tourism associations.” |
| `organizational_governance_accountability` | Organizational governance and accountability | Ethical decision-making, oversight, transparency and accountability. Example: “We report on our decisions.” |
| `resource_acquisition_management` | Resource acquisition and management | Securing, allocating and managing financial, public or other resources. Example: “We receive public funding.” Receipt alone does not establish a partnership. |
| `organizational_development_administration` | Organizational development and administration | Building institutional capacity or administering, delivering and implementing the organization's programs. Example: “We administer regional programs.” Add only when administration or capacity is itself expressed. |
| `general_stewardship` | General stewardship | Stewardship or responsible destination management without a specific environmental, social or economic objective. Example: “We uphold stewardship values.” Do not automatically add this to specific stewardship activities. |
| `social_equity_inclusion` | Social equity and inclusion | Addressing inequity or barriers to participation, including gender and economic equity. Example: “We reduce barriers to participation.” Distinguish equitable distribution from aggregate economic growth. |
| `indigenous_self_determination_reconciliation` | Indigenous self-determination and reconciliation | Advancing Indigenous authority, rights, protocols, self-determination or reconciliation. Example: “We support First Nations in setting their own tourism protocols.” Distinguish from Indigenous tourism enterprise development. |
| `other` | Other | An expressed priority outside these categories. Identify it and explain why no existing category fits in the evidence note. Example: “We preserve historic artifacts.” |
| `not_expressed` | Not expressed | No priority is identified in the text. Example: “Our office is in Kamloops.” |
| `unclear` | Unclear | The priority needs further review. Example: “We support growth” does not specify what grows. |

## Beneficiaries and social groups

These categories identify represented beneficiaries and material Actors in separate fields. Destination / region and Natural environment and wildlife are beneficiary-only categories, not social actor groups. Current and future generations may be a social Actor when the grammar assigns them agency. Non-social Actor is an agency-only category. A mentioned group, a grammatical participant or a place is not automatically a beneficiary. Code a beneficiary only if a benefit, support or service is explicitly directed to the group or destination, or the relationship is clearly established by immediate surrounding text. Use Not expressed when no beneficiary is identifiable; use Unclear when the wording expresses a benefit but its recipient remains ambiguous. Record a brief note when contextual recovery or competing interpretations matter. Select the most specific supported group; add multiple groups only if each has its own textual warrant. Do not infer actual economic or social outcomes from promotional claims.

| ID | Label | Tooltip |
|---|---|---|
| `tourism_industry` | Tourism businesses and operators | Tourism enterprises, operators or industry participants. Example: “We train tourism operators.” |
| `members` | Organizational members | People or organizations identified through membership. Example: “Our members receive marketing support.” |
| `residents_communities` | Residents and communities | Local people or communities represented as benefiting, not simply a named destination or region. Example: “Our programs benefit local residents.” |
| `destination_region` | Destination / region | A geographical destination or destination brand represented as benefiting through an expressed improvement, protection, support or advantage. Example: “We strengthen the region’s competitiveness.” A place named only as the location or destination of tourism activity does not establish a beneficiary; “We attract visitors to the region” does not by itself warrant this code. Do not infer benefits for residents, businesses or members solely from benefits to a place. Beneficiary only. |
| `visitors_travellers` | Visitors and travellers | Tourists, visitors or travellers. Example: “We improve the visitor experience.” |
| `indigenous_peoples_nations` | Indigenous peoples and Nations | Indigenous peoples, communities or Nations. Example: “We provide support to First Nations communities.” |
| `government` | Government | Governments or public-sector authorities. Example: “We provide municipalities with tourism data.” |
| `rdmo` | RDMO itself | The regional destination organization. Owning a plan or administering a program alone does not establish a benefit. Example: “The program strengthens our association.” |
| `natural_environment_wildlife` | Natural environment and wildlife | Ecosystems, habitats, natural resources or wildlife explicitly represented as benefiting or being protected. Example: “We restore wildlife habitat.” Beneficiary only; an inanimate natural entity acting remains a Non-social Actor. |
| `current_future_generations` | Current and future generations | Present or future generations explicitly represented as beneficiaries. Example: “We conserve resources for future generations.” Long-term objectives alone do not identify this beneficiary. |
| `other` | Other | A group or entity outside these categories. Identify it and explain why no existing category fits in the evidence note. Example: “Our campaign supports local charities.” |
| `not_expressed` | Not expressed | No beneficiary is identifiable in the text. Example: “We develop a regional plan” names no beneficiary. |
| `non_social` | Non-social Actor | An object, event or abstract concept acting in a material process; used for agency only. Example: “Tourism revenue supports jobs” → Tourism revenue is a non-social Actor. |
| `unclear` | Unclear | The group's identity or role needs further review. Example: “We support stakeholders” leaves the group unspecified. |

## CDA

| ID | Label | Tooltip |
|---|---|---|
| `text` | Text | What do the words and grammatical choices do? Example: Examine who is the Actor in “We develop tourism.” |
| `discursive_practice` | Discursive practice | Who produced the text, for whom and how is it circulated? Example: Ask whether an About page addresses members or visitors. |
| `social_practice` | Social practice | Whose interests are foregrounded and what is presented as normal? Example: Examine how an About page frames tourism growth as a shared community goal. |

These dimensions guide interpretation of selected passages rather than adding compulsory clause codes.

## Coding provenance

| ID | Label | Tooltip |
|---|---|---|
| `human_original` | Human original | A researcher-initiated annotation, rather than an accepted or edited machine code proposal. This field records annotation origin, not the tools used during coding. Example: the researcher assigns codes to a source clause and later revises them after reviewing the codebook. |
| `human_accepted` | Human accepted | A machine proposal reviewed and accepted by the researcher. Example: Earl reviewed a proposed process type and kept it. |
| `human_edited` | Human edited | A machine proposal reviewed and revised by the researcher. Example: Earl changed a proposed beneficiary after review. |
| `machine_proposed` | Machine proposed | A machine proposal awaiting human review. Example: Codex proposed a process type; Earl has not reviewed it. |

## Source scope and supplementary evidence

- Include the substantive, page-specific institutional self-description and service narrative of the selected About-page capture. Exclude recurring site-wide headers, footers, navigation, legal notices and boilerplate from comparative clause counts, irrespective of subject matter or publication year.
- Retain site-wide land acknowledgements and other relevant footer statements as separately labelled contextual discourse for qualitative CDA. Record their location and organizational attribution. A land acknowledgement incorporated into the substantive page narrative remains eligible under the ordinary clause rules.
- Retain partner lists, logos, certification labels and similar non-clausal evidence separately for institutional profiles or governance analysis. Record displayed claims and affiliations without treating them as verified relationships, and without inventing grammatical processes. Page-specific prose describing those relationships remains eligible for clause coding.
- Preserve excluded source material and apply the same scope rule to each RDMO and capture year. Exclude out-of-scope suggestions rather than deleting the original source. Supplementary evidence does not enter the denominator of reviewed clauses.

*Scope clarification to v0.9; coding fields and category definitions are unchanged.*

## Clause boundary and review rules

### Clause boundaries

- Code one distinct grammatical process per clause, including relevant auxiliaries and non-finite markers. Separate coordinated, dependent and eligible embedded processes. Recover shared participants from context rather than extending selections unnecessarily.
- Prefer non-overlapping contiguous selections. Example: separate “We seek” from “to improve services”. Retain their relationship through source context rather than duplicating text or inventing a participant.
- Permit overlap only when an embedded clause interrupts the main clause and a contiguous selection cannot retain its process and explicit participants otherwise. Example: in “Our plan, developed by members, is evolving”, select the full sentence for “is evolving” and the nested clause “developed by members”. Explain the necessary overlap in the evidence note. Never code the same process twice.
- Include finite and non-finite processes when they express a distinct eligible institutional action, relationship or objective. Retain context for attribution, modality and negation. Nominalizations and fixed temporal expressions do not automatically qualify. Embedded clauses retained solely as participants are not automatically coded again; apply the same eligibility rule across years.
### Classification and context

- Code priorities and beneficiaries per process; do not automatically inherit neighbouring categories. Contextual recovery requires a clear textual link. Use Other only for an expressed concept outside the available categories, with an explanatory note. Use Not expressed for absence and Unclear for genuine uncertainty.
- A heading, list stem or fragment without a process is not independently coded as a clause. If a stem contains a process, evaluate it separately; retain the link to its list or complement. Do not invent a missing process or participant.
- Keep geographical circumstances separate from grammatical participants. In the absence of a dedicated circumstance field, retain these words in the source and do not force a participant code. A place can be a participant if the grammar genuinely assigns it a participant role.
### Review and comparisons

- Resolve each candidate boundary by coding, adjustment or explicit exclusion. Review the whole source for eligible omitted clauses before confirming completion. A suggested boundary is not an established clause.
- For comparisons, distinguish reviewed clause counts from page completion. Use the number of reviewed clauses as the denominator, and remember priorities and beneficiaries may have multiple codes per clause. A partial page is not a complete representation of its period.
- Re-review the reference page using these rules before applying them to other periods. Save material coding uncertainty or contextual justification in the evidence note. A note is required for Other, including Other participant roles or Actor groups, and necessary overlapping boundaries. Preserve the original workbook and record AI-assisted rule development and review in the project disclosure.

