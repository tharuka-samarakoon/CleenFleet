# CleenFleet 🚛

**Track the Truck. Keep Sri Lanka Clean.**

CleenFleet helps households in Sri Lanka answer two questions before putting out their waste: **Which bags should go out today? When will the truck arrive?**

The team has built a clickable Figma prototype for residents, collection crews and council staff. It shows how a household could check a collection window, report a missed pickup and follow the council’s response.

[Prototype walkthrough](docs/submission_2/walkthrough/Links.md) · [Design rationale](docs/submission_2/SparkX26_S2_CleenFleet.pdf) · [Validation results](docs/submission_3/README.md)

## Why schedules come first

Residents who rely on the truck horn can miss it indoors. A fixed timetable helps them plan, but it cannot tell them when a truck is running late.

In our December survey, **14 of 16 residents** said they had missed the truck at least once in a typical month. When asked which features would help, residents could choose more than one.

| Feature | Residents who selected it |
| --- | ---: |
| Collection schedules | 14 of 16 |
| Arrival alerts | 13 of 16 |
| Live truck location | 10 of 16 |

Based on these responses, we plan to put today’s waste type and pickup window on the first screen, with the map one tap away.

## How a pickup would work

| User | Before and during collection | If a pickup is missed |
| --- | --- | --- |
| Resident | Check which waste to prepare, see the truck’s latest location and receive arrival or delay alerts. | Send a photo and location, then track the report by ID. |
| Truck driver | Follow the assigned route and record stops while parked. | Record why a stop was missed and save the update offline if necessary. |
| Council supervisor | Publish schedules and monitor route progress. | Review the report, assign a crew and confirm collection before closing it. |

### When the signal drops

The proposed system would keep the last saved schedule visible and hide the arrival estimate when location data becomes outdated. Drivers could use the saved route and sync updates after reconnecting. Location sharing would require driver consent and council approval and would run only during active routes.

## Concept videos

- [Missed truck and arrival alerts](docs/submission_3/evidence/concept-demos/Missed_Truck.mp4) — A resident misses the horn, then uses an advance alert to prepare for the next pickup.
- [Wheelchair accessibility and missed pickup reporting](docs/submission_3/evidence/concept-demos/Wheelchair_Accessibility.mp4) — A wheelchair user reports waste blocking a path and receives an update when the crew clears it.

These AI-assisted videos illustrate proposed workflows. They do not document a field trial.

## Prototype testing

On 18–19 December 2026, 16 residents, three collection workers and two council officers responded to our voluntary Sinhala and English survey. Participants reported how they completed tasks in the Round 2 Figma prototype.

| Task | Without help | With help | Could not open or did not try |
| --- | ---: | ---: | ---: |
| Resident — Find the next pickup time and truck location | 9 | 4 | 2 |
| Driver — Find the next stop and record the outcome | 1 | 2 | 0 |
| Council admin — Find a missed pickup report and check route status | 0 | 2 | 0 |

One resident skipped the task question. Of the 15 who answered, **9 (60%)** reported completing the task without help. Two drivers and both council officers needed assistance. We plan to retest a direct schedule link, simpler stop controls and a clearer list of missed pickups.

The sample was small and self-selected. One respondent used a demo role. The results describe reported experiences and cannot establish repeat use or performance on a live route.

[Survey charts](docs/submission_3/evidence/Survey_Summary.pdf) · [Prototype test results](docs/submission_3/evidence/Prototype_Test_Results.pdf) · [Peer feedback](docs/submission_3/evidence/Peer_Feedback/)

## Proposed pilot

We propose a four-week pilot with **30–50 volunteer households, one collection crew and one council supervisor**. Colombo was our initial area of interest. The pilot route remains unconfirmed and depends on local authority approval.

| Measure | Pilot target | How we would check it |
| --- | --- | --- |
| Unaided task completion | At least 80% in week one | Observe residents finding their next pickup and truck location. |
| Repeat use | At least 50% of initial users return by the second pickup | Compare anonymous return codes. |
| Missed pickups | 20% fewer than in the previous four weeks | Compare weekly diaries from the same households. |
| Report review | At least 80% reviewed within 24 hours | Compare submission and first-review timestamps. |

We would test hosting capacity and mobile data usage before deployment. If funding is limited, we would prioritise schedules and reporting over continuous tracking.

## Project status and submissions

| SparkX ’26 stage | Progress | Materials |
| --- | --- | --- |
| Round 1 · Problem and proposal | Proposal completed | [Project proposal](docs/submission_1/) |
| Round 2 · Interface design | Three clickable Figma interfaces completed | [Design files](docs/submission_2/prototype-export/) · [Walkthrough](docs/submission_2/walkthrough/Links.md) |
| Round 3 · Audience and market validation | Survey and task results documented | [Submission folder](docs/submission_3/) · [Evidence guide](docs/submission_3/README.md) |
| Live pilot | Proposed, pending approval | [Pilot cost sources](docs/submission_3/evidence/Cost_Sources/) |

## Proposed architecture

The resident and driver interfaces and the council dashboard would share a backend for schedules, route updates and reports. Any simulated truck positions used in demonstrations should be clearly labelled.

| Component | Proposed technology | Purpose |
| --- | --- | --- |
| Web interfaces | React and Vite | Build the resident, driver and council views. |
| Backend | Node.js and Express | Process route updates, schedules and missed pickup reports. |
| Storage | MySQL | Store routes, stops, assignments and report history. |
| Maps | Leaflet and OpenStreetMap | Show routes and the latest available truck location. |
| Live updates | Socket.IO | Deliver changes in route progress and delays. |

## Team CleenFleet

**SparkX ’26 · Inter-University Ideathon and Prototype Challenge**

- Tharuka Samarakoon — Team lead
- Induwara Ashinsana
- Hasitha Eranga
- Kalindu Sankalpa

## AI disclosure

The team collected the survey responses. Google Gemini, Claude and ChatGPT assisted with interface ideas, survey analysis, writing and layout. We also used AI tools to create the concept demonstrations.

## License

The team has not yet specified a project license. Third-party materials remain subject to their respective terms.
