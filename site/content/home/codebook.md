---
title: Codebook
version: '1.0'
status: Published documentation
---

# Codebook

*Version 1.0*

The Language page compared how B.C.'s five independent regional destination management organizations (RDMOs) described their roles, institutional priorities and represented beneficiaries. The research examined whether their language shifted from economic and industry development toward community development, and whether it placed greater emphasis on residents over time.

The analysis drew on 23 selected About-page captures dated 1998–2026, retrieved from organizational websites and the Internet Archive's Wayback Machine. The selection rule favoured the earlier capture where successive versions contained no substantive changes.

Systemic functional linguistics (SFL) provided the framework for identifying grammatical processes and participants. Additional coding categories captured institutional priorities and represented beneficiaries. Critical discourse analysis (CDA) provided a framework for interpreting the language in its wider institutional and social context.

The researcher coded the earliest and latest selected captures for each RDMO. ChatGPT produced machine-proposed annotations for the intermediate captures. The researcher corrected numerous clause boundaries but did not independently review the proposed codes. The published charts and tables included reviewed annotations and populated machine proposals, with their provenance distinguished. Neither the annotations nor their aggregation established actual organizational conduct or outcomes.

The examples below were constructed for illustration; they were not quotations or findings from the corpus.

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

The participant rules required exact source wording for explicit processes and participants, including pronouns whose referents appeared in earlier clauses. Implicit participants were defined as absent from the selected clause but recoverable from immediate grammatical or discourse context; omitted participants were absent and could not be reliably identified. The rules distinguished programs, administering organizations and members unless the source established their relationship. Abstract or inanimate material Actors fell under Non-social Actor unless the wording represented an identifiable social actor performing the action.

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

The framework distinguished represented beneficiaries from material Actors. Destination / region and Natural environment and wildlife were beneficiary-only categories; Non-social Actor was an agency-only category. Current and future generations could be a social Actor where the grammar assigned them agency. Mentioning a group, participant or place did not establish a benefit. The beneficiary rules required an explicit benefit, service or support directed to a group or destination, or a clear relationship in the immediate context. Not expressed denoted an absent beneficiary; Unclear denoted an ambiguous beneficiary. The rules required the most specific supported category, separate textual support for each additional category and a brief evidence note where contextual recovery or competing interpretations mattered. Promotional claims did not establish actual economic or social outcomes.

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

These dimensions guided interpretation of selected passages rather than adding compulsory clause codes.

## Coding provenance

| ID | Label | Tooltip |
|---|---|---|
| `human_original` | Human original | A researcher-initiated annotation, rather than an accepted or edited machine code proposal. This field records annotation origin, not the tools used during coding. Example: the researcher assigns codes to a source clause and later revises them after reviewing the codebook. |
| `human_accepted` | Human accepted | A machine proposal reviewed and accepted by the researcher. Example: Earl reviewed a proposed process type and kept it. |
| `human_edited` | Human edited | A machine proposal reviewed and revised by the researcher. Example: Earl changed a proposed beneficiary after review. |
| `machine_proposed` | Machine proposed | A machine proposal awaiting human review. Example: ChatGPT proposed a process type; the researcher has not reviewed it. |

## Source scope and supplementary evidence

The scope rules distinguished the substantive About-page narrative from other material displayed on the website.

- The primary corpus included page-specific institutional self-description and service narratives. Recurring site-wide headers, footers, navigation, legal notices and boilerplate were outside the comparative clause counts, irrespective of subject matter or year.
- The rules treated site-wide land acknowledgements and other relevant footer statements as contextual discourse for qualitative CDA, with separate source location and organizational attribution. Land acknowledgements incorporated into the substantive page narrative remained eligible under the ordinary clause rules.
- Partner lists, logos, certification labels and similar non-clausal material were supplementary institutional evidence. The rules distinguished displayed claims and affiliations from verified relationships. Page-specific prose describing these relationships remained eligible for coding.
- Excluded source material was preserved separately from eligible clauses. The same scope rules applied across RDMOs and years. Supplementary evidence was outside the analytical denominators.

## Clause boundary and review rules

### Clause boundaries

- The unit of analysis was one distinct grammatical process per clause, including relevant auxiliaries and non-finite markers. Coordinated, dependent and eligible embedded processes were treated separately, with shared participants recoverable from context.
- The rules favoured non-overlapping contiguous selections. For example, “We seek” and “to improve services” formed separate selections whose relationship remained recoverable from the source.
- The rules permitted overlap only when an embedded clause interrupted the main clause and no contiguous selection could otherwise retain its process and explicit participants. In “Our plan, developed by members, is evolving”, the full sentence could represent “is evolving” and the nested selection “developed by members”. Such overlap required an evidence note; duplicate coding of a process was prohibited.
- Finite and non-finite processes were eligible when they expressed distinct institutional actions, relationships or objectives. Attribution, modality and negation remained relevant. Nominalizations, fixed temporal expressions and embedded clauses functioning solely as participants did not automatically qualify.

### Classification and context

- Priority and beneficiary classifications applied to individual processes. Contextual recovery required a clear textual link rather than automatic inheritance from neighbouring clauses. Other required an explanatory note; Not expressed denoted absence, and Unclear denoted genuine uncertainty.
- Headings, list stems and fragments without a grammatical process were not independent clauses. Stems containing a process were eligible, with the relationship to the list or complement retained. The rules prohibited invented processes or participants.
- The rules distinguished geographical circumstances from grammatical participants. Circumstantial wording remained in the source because the framework lacked a dedicated circumstance field. Places could be participants where the grammar assigned them a participant role.

### Review and comparisons

- The review procedure required coding, adjusting or excluding candidate boundaries and checking the source for omitted clauses before confirming page completion. A suggested boundary alone did not constitute an established clause.
- The published comparisons distinguished reviewed annotations from unreviewed machine proposals. Populated annotations contributed to the analytical denominator; incomplete drafts, rejected boundaries and supplementary evidence did not. Priorities and beneficiaries could carry multiple codes per clause, so percentages could exceed 100% in aggregate. A partial page did not establish complete representation of its period.
- Evidence notes documented material uncertainty and contextual justification. The rules required notes for Other, including other participant roles and Actor groups, and for necessary overlapping boundaries. The machine-proposed annotations remained provisional despite the boundary corrections and consolidation of the codebook.

